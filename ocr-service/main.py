"""
OCR service: turns a payslip (PDF, PNG or JPEG) into lines of text.

Receives: POST /ocr with a multipart field "file" (PDF, PNG or JPEG, at most 10 MB).
Returns:  {"lines": [{"text": "Gross Pay: 85,000.00", "confidence": 0.97}, ...]}, top to bottom.
          "confidence" is the lowest word score in the line (a line is as trustworthy as its weakest word).
          GET /health returns {"status": "ok"}.
Called by: the NestJS API (backend/src/documents/documents.controller.ts).
One job only: pixels to text. Parsing and the YTD check live in tested TypeScript.

Run: cd ocr-service && .venv/bin/uvicorn main:app --port 8000
"""
import time

import cv2
import numpy as np
import pypdfium2 as pdfium
from fastapi import FastAPI, File, HTTPException, UploadFile
from paddleocr import PaddleOCR

MAX_BYTES = 10 * 1024 * 1024
MAX_PDF_PAGES = 3

# Loaded once. PaddleOCR 2.10 (the installed version) uses PP-OCRv4 English models, downloaded to
# ~/.paddleocr on first start. use_angle_cls=False skips the text-line orientation model (payslips are upright).
started = time.time()
ocr = PaddleOCR(lang="en", use_angle_cls=False, show_log=False)
print(f"PaddleOCR ready in {time.time() - started:.1f}s", flush=True)

app = FastAPI()


def to_images(data: bytes) -> list[np.ndarray]:
    """File bytes -> BGR images. The type is sniffed from the bytes, never trusted from the client."""
    if data.startswith(b"%PDF"):
        try:
            pdf = pdfium.PdfDocument(data)
        except pdfium.PdfiumError:
            raise HTTPException(400, "The PDF could not be opened (damaged or password-protected).")
        # Scale 2 = 144 dpi, sharp enough for small payslip print.
        pages = [pdf[i].render(scale=2).to_pil().convert("RGB") for i in range(min(len(pdf), MAX_PDF_PAGES))]
        return [cv2.cvtColor(np.array(page), cv2.COLOR_RGB2BGR) for page in pages]
    if data.startswith(b"\x89PNG") or data.startswith(b"\xff\xd8\xff"):
        image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if image is not None:
            return [image]
    raise HTTPException(400, "Upload a PDF, PNG or JPEG file.")


def to_lines(words: list | None) -> list[dict]:
    """PaddleOCR boxes -> text lines. A box joins the current line when its vertical centre is within
    half a box height of the line's first box; boxes in a line are read left to right."""
    boxes = sorted(
        ({"x": min(p[0] for p in box), "y": sum(p[1] for p in box) / 4,
          "h": max(p[1] for p in box) - min(p[1] for p in box), "text": text, "score": score}
         for box, (text, score) in words or []),
        key=lambda b: b["y"])
    lines: list[list[dict]] = []
    for b in boxes:
        if lines and abs(b["y"] - lines[-1][0]["y"]) < b["h"] / 2:
            lines[-1].append(b)
        else:
            lines.append([b])
    return [{"text": " ".join(b["text"] for b in sorted(line, key=lambda b: b["x"])),
             "confidence": round(min(b["score"] for b in line), 3)} for line in lines]


# async on purpose: requests run one at a time, because the PaddleOCR predictor is not thread-safe.
@app.post("/ocr")
async def read_document(file: UploadFile = File(...)):
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(400, "The file is larger than 10 MB.")
    lines = []
    for image in to_images(data):
        lines += to_lines(ocr.ocr(image, cls=False)[0])  # [0]: results for the one image passed in
    return {"lines": lines}


@app.get("/health")
def health():
    return {"status": "ok"}
