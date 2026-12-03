# Tasks

## Active
- [ ] **Phase 0: Setup** - scaffold + design direction, ~15 min
  - [x] Agent rules (CLAUDE.md), Postgres on :5433 (docker compose), dev.sh, .gitignore
  - [x] NestJS + Next.js scaffolds
  - [x] PRODUCT.md (product record for the design work)
  - [ ] PaddleOCR Python 3.11 venv install (running in background)
  - [ ] Prisma 6 schema + first migration
  - [ ] Design direction round (you pick a card)
  - [ ] Commit `chore: scaffold`
- [ ] **Phase 1: Core income** - six conversions with formulas, validation, applicant workspace, live summary, submit
  - Jest: conversions, negative amount, missing hours, unknown frequency, ₹91,666.67 total
  - Playwright: apply-income, validation
- [ ] **Phase 2: Analysis + underwriter** - variable income, DTI, salary benchmark, queue, review, report, audit trail
  - Benchmark: open Indian salary data (≤10 min search; ask you if none downloads)
  - Jest: ₹15,000 declining rule, DTI 25% / 50% / zero income, benchmark checks
  - Playwright: underwriter-flow
- [ ] **Phase 3: Documents** - PaddleOCR service, synthetic payslips, parser, YTD check, autofill
  - Jest: parser, YTD match / mismatch / missing periods
  - Playwright: payslip
- [ ] **Phase 4: Finish** - design finish review, DESIGN.md, README, full test run, final commit

## Waiting On

## Someday
- [ ] **Form 16 parsing** - only if time is left
- [ ] **Login for applicant / underwriter roles** - skipped for the demo

## Done
