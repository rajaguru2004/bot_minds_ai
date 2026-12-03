# Tasks

## Active
- [ ] **Phase 2: Salary benchmark data** - helper agent is loading an open Indian salary dataset and the seed script
- [ ] **Phase 4: Finish** - design check, DESIGN.md, README, full test run, final commit

## Waiting On

## Someday
- [ ] **Form 16 parsing** - only if time is left
- [ ] **Login for applicant / underwriter roles** - skipped for the demo
- [ ] **Indian-grouped amounts while typing** (e.g. 85000 → 85,000 on blur)

## Done
- [x] ~~**Phase 0: Setup**~~ (2026-12-03)
  - Agent rules, Postgres :5433, dev.sh, NestJS + Next.js, Prisma schema + migration, PRODUCT.md
  - Design direction chosen: Calculator Tape
- [x] ~~**Phase 1: Core income**~~ (2026-12-03)
  - Six conversions with formulas, zod validation, live preview API, applicant workspace with the tape
  - Jest: 46 tests · Playwright: apply-income, validation (5 flows)
- [x] ~~**Phase 2: Analysis + underwriter**~~ (2026-12-03), except the benchmark dataset
  - Variable income (declining rule), DTI 45% flag, benchmark rules, queue, review, report, audit trail
  - Playwright: underwriter-flow (submit → review → report with 2 snapshots)
- [x] ~~**Phase 3: Documents**~~ (2026-12-03)
  - PaddleOCR FastAPI service, synthetic payslips, parser, YTD check, review-then-use autofill
  - Playwright: payslip (match + mismatch)
