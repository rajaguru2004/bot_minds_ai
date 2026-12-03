# Tasks

## Active

## Waiting On
- [ ] **Decide on the salary dataset licence** - for Raja Guru, before pushing to a public repo
  - Kaggle/Glassdoor 2022 data is cited but has no open licence (see backend/prisma/data/SOURCE.md)
  - Option: swap in MoSPI PLFS unit-level data (needs your free microdata.gov.in login)

## Someday
- [ ] **Form 16 parsing** - only if time is left
- [ ] **Login for applicant / underwriter roles** - skipped for the demo
- [ ] **Tape item counter** - "003 lines" at the foot of the tape, like a real printing calculator

## Done
- [x] ~~**Phase 0: Setup**~~ (2026-12-03)
  - Agent rules, Postgres :5433, dev.sh, NestJS + Next.js, Prisma schema + migration, PRODUCT.md
  - Design direction chosen: Calculator Tape
- [x] ~~**Phase 1: Core income**~~ (2026-12-03)
  - Six conversions with formulas, zod validation, live preview API, applicant workspace with the tape
- [x] ~~**Phase 2: Analysis + underwriter**~~ (2026-12-03)
  - Variable income (declining rule), DTI 45% flag, salary benchmark (50 rows from real data), queue, review, report, audit trail
- [x] ~~**Phase 3: Documents**~~ (2026-12-03)
  - PaddleOCR FastAPI service, synthetic payslips, parser, YTD check, review-then-use autofill
- [x] ~~**Phase 4: Finish**~~ (2026-12-03)
  - Design review (fix: numbered snapshots), DESIGN.md, README with screenshots
  - 46 Jest tests + 11 Playwright flows passing
