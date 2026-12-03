# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
User-specified: Next.js + TypeScript (frontend), NestJS (API), PostgreSQL with Prisma (data), Python FastAPI + PaddleOCR (payslip reading).

## Users
- **Loan applicants** in India: enter their income sources, two-year variable income history and monthly debts, and upload a payslip so the form fills itself.
- **Underwriters** at a bank or lender: open each submitted application, check and correct inputs, read the risk flags and produce a report they can understand in about a minute.

## Product Purpose
Turn an applicant's mixed income (salary, overtime, bonus, commission, rental, other; paid hourly to annually) into one defensible **qualifying monthly income**, then show existing debt load (DTI) and risk signals. Success: every figure is correct, every warning has a clear reason, and an underwriter can trust and explain the result.

## Positioning
A transparent, rule-based calculator: every monthly figure shows its formula (e.g. `5,000 × 52 ÷ 12`), every flag states its reason with the numbers, and no AI touches the maths. OCR only reads documents; extracted values are reviewed by a person before use.

## Operating Context
- Currency INR with Indian digit grouping (₹1,20,000). Indian payslips are usually monthly; the financial year runs April–March.
- Rules: six frequency conversions; variable income averaged over 24 months unless the recent year declined (then recent year only); DTI flagged above 45%; salary compared with the 10th percentile, median and 90th percentile for occupation and location; payslip YTD cross-check.
- Built for a competition review: reviewers read the code and run the demo.

## Capabilities and Constraints
- Two roles, no login: applicant entry and underwriter review (role chosen on the home page).
- Flags are screening aids, never an automatic loan decision.
- Uploaded documents are not stored; only extracted fields and verification results are kept.
- Undecided: the Indian salary benchmark dataset (must be a real, cited open source).

## Evidence on Hand
- Sample payslips are synthetic and labelled as such. No real applicant data, customers, testimonials or bank names exist; none may be invented.

## Product Principles
1. Show the working: a number without its formula is unfinished.
2. Flag, don't decide: every warning explains itself and leaves the decision to the underwriter.
3. Preserve the original: keep what was entered or extracted, and how each result was reached.
4. The backend is the authority on validity; the form only helps.
