/**
 * POST /api/documents/extract: reads a payslip and cross-checks its year-to-date figure.
 *
 * Receives: multipart/form-data with one field "file" (PDF, PNG or JPEG, at most 10 MB).
 * Returns:  { fileName, fields, verification, lines }
 *           fields       = values read from the payslip (payslip-parser.ts), for the user to review
 *           verification = the YTD check on those values (ytd-check.ts)
 *           lines        = the raw OCR text with a confidence per line
 * Calls:    the OCR service at OCR_URL (default http://localhost:8000). The file is never stored.
 * Used by:  the payslip upload card in the frontend.
 */
import {
  BadGatewayException,
  BadRequestException,
  Controller,
  Post,
  ServiceUnavailableException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { parsePayslip } from '../calc/payslip-parser';
import { verifyYtd } from '../calc/ytd-check';

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

@Controller('documents')
export class DocumentsController {
  @Post('extract')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async extract(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException('Attach a payslip in the "file" field (PDF, PNG or JPEG, up to 10 MB).');
    }
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(`Upload a PDF, PNG or JPEG file (got ${file.mimetype}).`);
    }

    const form = new FormData();
    // Uint8Array copy: TypeScript rejects a Node Buffer as a Blob part.
    form.append('file', new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), file.originalname);
    let response: Response;
    try {
      response = await fetch(`${process.env.OCR_URL ?? 'http://localhost:8000'}/ocr`, { method: 'POST', body: form });
    } catch {
      throw new ServiceUnavailableException(
        'The OCR service is not running on port 8000. Start it with: cd ocr-service && .venv/bin/uvicorn main:app --port 8000',
      );
    }
    if (response.status === 400) {
      // The OCR service explains what is wrong with the file (e.g. a damaged PDF); pass that on.
      const body = (await response.json()) as { detail?: string };
      throw new BadRequestException(body.detail ?? 'The OCR service could not read this file.');
    }
    if (!response.ok) {
      throw new BadGatewayException(`The OCR service failed to read the file (HTTP ${response.status}).`);
    }

    const { lines } = (await response.json()) as { lines: { text: string; confidence: number }[] };
    const fields = parsePayslip(lines.map((line) => line.text));
    return { fileName: file.originalname, fields, verification: verifyYtd(fields), lines };
  }
}
