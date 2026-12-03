#!/usr/bin/env bash
# Rebuilds the synthetic payslip PDFs with the Chromium that Playwright caches.
# Receives: payslip-match.html (the one hand-written source).
# Produces: payslip-mismatch.html (same page, only YTD Gross 5,10,000.00 -> 4,20,000.00),
#           payslip-match.pdf and payslip-mismatch.pdf.
# Run: ./samples/make-pdfs.sh
set -e
cd "$(dirname "$0")"

CHROME=$(ls ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome | sort -V | tail -1)
sed 's/₹5,10,000\.00/₹4,20,000.00/' payslip-match.html > payslip-mismatch.html

for name in payslip-match payslip-mismatch; do
  "$CHROME" --headless --no-sandbox --no-pdf-header-footer --print-to-pdf="$PWD/$name.pdf" "file://$PWD/$name.html"
done
