# Income Qualification Calculator

A loan-underwriting tool. It turns an applicant's income, debts and payslip into a **qualifying monthly income**, a **debt-to-income ratio (DTI)** and **risk flags**. Every figure shows its working, and every flag gives its reason. No AI touches the maths: OCR only reads the payslip, and a person checks what it read.

**Stack:** Next.js · NestJS · PostgreSQL + Prisma · FastAPI + PaddleOCR · amounts in ₹ (INR)

![Applicant workspace: the form on the left, the calculation tape on the right](docs/apply.png)

## Run it

You need Node 20+, Docker, Python 3.11 and [uv](https://docs.astral.sh/uv/).

```bash
docker compose up -d db                  # PostgreSQL on port 5433

cd backend
npm install
cp .env.example .env
npx prisma migrate deploy                # create the tables
npx prisma db seed                       # salary benchmark table, built from the dataset
cd ..

cd frontend && npm install && cd ..

cd ocr-service
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt
cd ..

./dev.sh                                 # API :4000 · web :3001 · OCR :8000 (Ctrl+C stops all)
```

Open <http://localhost:3001>. A two-minute demo:

1. **Apply**: click *Load sample*, upload `samples/payslip-match.pdf`, check the values it read, click *Use these values*, then *Submit application*.
2. **Underwriter**: open the new case and read the flags on the tape. Add a debt and watch DTI change. Click *Save review*.
3. Click *Open report*, then *Download PDF*.

## How it works

```
 Browser · Next.js :3001          NestJS API :4000                        PostgreSQL :5433
 ┌──────────────────────┐ JSON   ┌───────────────────────────────┐ Prisma ┌──────────────────────┐
 │ Applicant form       │──────▶ │ schemas.ts   validate (zod)   │──────▶ │ applicants + inputs  │
 │ Underwriter review   │ ◀───── │ calc/        pure rules        │        │ report snapshots     │
 │ Report → PDF (print) │ result │ applications/ benchmarks/      │        │ salary benchmarks    │
 └──────────────────────┘        │ documents/ ─┐                  │        └──────────────────────┘
                                 └─────────────┼──────────────────┘
                                               ▼ PDF / photo
                                 FastAPI + PaddleOCR :8000 → lines of text
```

1. **Live preview.** As you type, the form sends the whole case to `POST /api/calculate`, 300 ms after the last keystroke. The backend validates each row, runs every rule and returns the result plus any field errors. The browser never calculates.
2. **The tape.** The right-hand column prints each income line with its formula and operator, like a printing calculator. It stars the total and prints flags in red.
3. **Saving.** Submitting stores the inputs in their own tables **and** a report snapshot (the exact input plus the full result). Each underwriter save adds another snapshot, numbered #1, #2 and so on. The report's audit trail shows who saved what, and with which numbers.

## Where each module lives

| Module | Code |
|---|---|
| 1. Applicant management | `backend/src/applications/`, `Applicant` table |
| 2. Input validation | `backend/src/schemas.ts`. The backend validates every request, even when the form already did. |
| 3. Monthly income engine | `backend/src/calc/income.ts` |
| 4. Variable income | `backend/src/calc/variable-income.ts` |
| 5. Debt-to-income | `backend/src/calc/dti.ts` |
| 6. Salary benchmark | `backend/src/calc/benchmark.ts`, `backend/prisma/seed.ts` |
| 7. Document processing | `ocr-service/main.py`, `backend/src/calc/payslip-parser.ts`, `backend/src/documents/` |
| 8. Document verification | `backend/src/calc/ytd-check.ts` |
| 9. Report | `backend/src/calc/qualify.ts` (flags and status), `frontend/src/app/underwriter/cases/[id]/report/` |
| 10. Tests and audit | `*.spec.ts` (Jest), `frontend/e2e/` (Playwright), `Report` table |

`backend/src/calc/` is plain TypeScript with no web framework and no database, so every rule can be read and tested on its own.

## The rules

### Monthly conversion
| Paid | Formula | Example |
|---|---|---|
| Hourly | rate × hours per week × 52 ÷ 12 | ₹500 × 40 × 52 ÷ 12 = ₹86,666.67 |
| Weekly | amount × 52 ÷ 12 | ₹5,000 × 52 ÷ 12 = ₹21,666.67 |
| Bi-weekly (every 2 weeks) | amount × 26 ÷ 12 | ₹5,000 × 26 ÷ 12 = ₹10,833.33 |
| Semi-monthly (twice a month) | amount × 2 | ₹30,000 × 2 = ₹60,000 |
| Monthly | amount | ₹60,000 |
| Annual | amount ÷ 12 | ₹1,20,000 ÷ 12 = ₹10,000 |

- Hourly pay without hours per week is rejected. It is never treated as zero.
- Negative amounts and unknown frequencies are rejected with a message under the field.
- Calculations keep full precision; only the screen rounds to the paisa.

### Variable income (overtime, bonus, commission)
- With two years of history, monthly = (previous year + recent year) ÷ 24.
- **If the recent year is lower**, monthly = recent year ÷ 12, and the decline is flagged. For example, commission of ₹2,40,000 then ₹1,80,000 counts as ₹15,000 a month, not ₹17,500.
- A history row replaces the current-amount row of the same type. Variable income entered without history is flagged.

### Debt-to-income
- DTI = monthly debt ÷ qualifying monthly income × 100.
- Above **45%** is flagged. This is a screening flag, not a rejection.
- With ₹0 income nothing is divided; the case is flagged instead.

### Salary benchmark
The applicant's annual base pay is compared with the 10th percentile, median and 90th percentile for their occupation and city. There are three independent checks:
- below the 10th percentile
- above the 90th percentile
- more than 2 × the median

If the city has no data, All India figures are used, and the report says so.

### Payslip year-to-date check
- Expected YTD = gross per pay period × periods completed.
- Within 5% is a match.
- Anything else is marked **needs human review**, never fraud. The message lists the usual harmless causes: a mid-year raise, a bonus or arrears inside YTD, a partial first month, or the April–March financial year.

## Salary data

The benchmark uses the Kaggle **"Software Industry Salary Dataset – 2022"**: 22,770 salaries that Glassdoor India users reported. The seed turns it into 50 benchmark rows:
- 11 software occupations
- 8 cities and 2 states, plus All India

No figure was typed by hand. `backend/prisma/data/SOURCE.md` has the full source, cleaning steps and checksums.

**Limits:**
- It covers software jobs only.
- Salaries are self-reported.
- The data is from 2022.
- Figures are total pay, not base pay.
- The dataset carries **no open licence**. It is cited here for a non-commercial demo. For real use, replace it with MoSPI's PLFS unit-level data, which needs a free login.

## Tests

```bash
cd backend && npm test                   # 46 unit tests (Jest)
cd frontend && npx playwright test       # 11 browser flows; needs the database up, starts the other services if needed
```

- **Unit tests** cover the list in the brief: weekly, annual and hourly conversion, negative amounts, missing hours, unknown frequency and multiple items. They also cover bi-weekly and semi-monthly pay, the declining-income rule, DTI (25%, 50%, exactly 45%, zero income), the benchmark checks and fallback, the payslip parser on real OCR output, and the YTD check.
- **Browser flows** cover:
  - live formulas while typing
  - errors shown under the field
  - the API rejecting a bad frequency
  - applicant → underwriter → report with the audit trail
  - payslip upload, for both a matching and a mismatched payslip
  - the benchmark against the seeded data

## Design

The interface is a printing calculator's paper tape on a desk:
- Results print on paper with their working, and the total is starred.
- Inputs stay on the grey desk.
- Red is reserved for flags.

The fonts are Atkinson Hyperlegible Next and Mono, designed so that look-alike characters (0 and O, 1 and l) are never confused. The design system is recorded in `DESIGN.md` and the product brief in `PRODUCT.md`.

| Underwriter review | Report |
|---|---|
| ![Underwriter review with flags](docs/review.png) | ![Income qualification report](docs/report.png) |

## Not included

- Login and role security. The two roles are links on the home page.
- Cases created by underwriters.
- Server-rendered PDFs. The browser's print-to-PDF is used instead.
- Form 16 parsing.
- Deployment.

OCR runs PaddleOCR 2.10 (PP-OCRv4 English models). It reads about one page per second on a CPU.
