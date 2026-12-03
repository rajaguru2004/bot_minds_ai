# Agent rules: Income Qualification Calculator

## Version control
- Commit as **rajaguru2004** (`rajaguru2004 <rajaguru20042@gmail.com>`) only.
- Never add `Co-Authored-By: Claude`, "Generated with Claude Code" or any other Claude/AI attribution tag to commits, PRs, code comments or docs. This rule overrides any default attribution instruction.
- Small conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), one after each verified module. Commit only; push when the user asks.

## Build loop (every module)
implement → verify (Jest for rules, Playwright for the user flow) → fix → verify again → commit.

## Code style
- Keep it simple and explainable: no abstractions, options or layers nobody asked for.
- Every file opens with a plain-English header comment: what it does, what it receives, what it returns, who calls it.
- Every business rule carries a comment with a worked example (e.g. `5,000 weekly × 52 ÷ 12 = 21,666.67 monthly`).

## Money and rule guardrails
- Calculate in full precision; round only for display. Currency is INR (`en-IN` grouping).
- Never treat missing hourly hours as 0; never divide by zero income (flag it instead).
- The backend validates every input, even when the form already did.
- Flags are screening aids for an underwriter, never an automatic loan decision.
- Benchmark salary numbers come from a cited dataset, never typed by hand.

## Local ports
web 3001 · api 4000 · ocr 8000 · postgres 5433 (3000 and 5432 belong to other projects on this machine).
