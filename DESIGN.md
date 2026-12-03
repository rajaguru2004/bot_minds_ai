---
name: Income Qualification Calculator
description: A printing calculator's paper tape on a desk; every figure prints with its working.
colors:
  desk: "#e3e6e9"
  desk-raised: "#eef0f2"
  rule: "#c5cbd1"
  paper: "#fbfaf6"
  paper-rule: "#e4e0d5"
  ink: "#1d1d1b"
  ink-2: "#47463f"
  ink-3: "#626159"
  ribbon: "#b3261e"
  ribbon-wash: "#f8e4e1"
  ok: "#1d6b40"
  ok-wash: "#e1efe6"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.25
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
  figures:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "1rem"
    fontFeature: "tnum, zero"
  figures-total:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "1.875rem"
    fontWeight: 700
    fontFeature: "tnum, zero"
rounded:
  control: "6px"
  section: "10px"
spacing:
  tight: "0.75rem"
  field-gap: "1rem"
  section: "1.25rem"
  column-gap: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  button-quiet-hover:
    backgroundColor: "{colors.desk-raised}"
  field:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.5rem 0.625rem"
    height: "2.5rem"
  tape:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "1.5rem 1.25rem"
  sheet-section-active:
    backgroundColor: "{colors.desk-raised}"
    rounded: "{rounded.section}"
    padding: "{spacing.section}"
---

# Design System: Income Qualification Calculator

## Overview

**Creative North Star: "The Calculator Tape"**

The working is the interface. A printing calculator's paper roll sits beside the form and prints every conversion, average and ratio as the user types: the operand line in small print, the result right-aligned to the paisa with its operator, and the total starred. The tape tears off as the underwriter's report. The interface is an underwriting tool, so it stays quiet and familiar everywhere except the tape.

Inputs live on a cool grey desk; results live on warm paper. Carbon-black ink carries everything, and a red second ribbon, as on real printing calculators, appears only when something needs attention. Density is moderate: forms are grouped in lifted sections, and the tape is compact.

**Key Characteristics:**
- Paper means results; the desk means input.
- Every figure on paper shows its formula.
- Red appears only for flags, declines and over-limit values.
- Figures, formulas and serials are set in a tabular mono; everything else is set in a workhorse sans.
- State is carried by mark form (solid check, dashed circle, strike-through) as well as colour.

## Colors

Restrained: cool neutrals for the desk, a warm paper and one signal red.

### Primary
- **Carbon Ink** (#1d1d1b): all text and figures, primary buttons, focus rings and text selection.

### Secondary
- **Red Ribbon** (#b3261e): warnings, declining income, DTI over 45%, field errors, and the attention status. **Ribbon Wash** (#f8e4e1) backs the remove-row hover.
- **Ledger Green** (#1d6b40): passed checks and "Submitted / Reviewed" ticks. **Green Wash** (#e1efe6) is reserved for success grounds.

### Neutral
- **Desk Grey** (#e3e6e9): the page ground. **Raised Desk** (#eef0f2): the active form section and hover grounds.
- **Thermal Paper** (#fbfaf6): the tape, the report, the payslip review card and the queue table. **Paper Rule** (#e4e0d5): rules inside paper.
- **Desk Rule** (#c5cbd1): field borders and dividers on the desk.
- **Ink 2** (#47463f): labels and help text. **Ink 3** (#626159): formulas, captions and placeholders (at least 4.5:1 on paper).

### Named Rules
**The Red Ribbon Rule.** Red never decorates and never marks an action. If red is on screen, something needs the underwriter's attention.

**The Paper Is Results Rule.** Only computed or extracted output sits on paper. Inputs stay on the desk.

## Typography

**Body Font:** Atkinson Hyperlegible Next (with system-ui)
**Figures Font:** Atkinson Hyperlegible Mono (with ui-monospace), tabular figures and slashed zero

**Character:** Both faces were drawn so look-alike characters (0/O, 1/l/I) never get confused, which matters when every figure is money.

### Hierarchy
- **Display** (700, 3rem, 1.25): the home page statement only.
- **Headline** (700, 1.875rem; 1.5rem on phones): page titles such as "Loan application" and "Review APP-1004".
- **Title** (700, 1.125rem): form sections and report blocks.
- **Body** (400, 0.875rem): help text, kept to `max-w-prose`.
- **Label** (600, 0.75rem, Ink 2): field labels.
- **Figures** (mono, 1rem; formulas 0.75rem in Ink 3): tape lines, table money columns, serials and dates.
- **Figures total** (mono 700, 1.875rem on the tape, 2.25rem on the report): the starred qualifying income, always the largest figure.

### Named Rules
**The Fixed Ramp Rule.** Qualifying income is the largest figure on any screen, line results come next and formulas are the smallest. Nothing else uses the total's size.

**The Figures-Only Mono Rule.** Mono is for figures, formulas, serials and tape dates, never for labels or prose.

## Layout

- The container is `max-w-6xl` with 1rem gutters (1.5rem from `sm`).
- The workspace is a 12-column grid from `lg`: the form spans 7 columns and the tape 5, and the tape column is sticky.
- Below `lg` the tape follows the form, and a fixed bottom bar keeps the total and a "View tape" jump visible.
- Form rows collapse to 2 or 3 columns on phones, and remove buttons stay on the first line.
- Spacing rhythm: 0.75rem inside rows, 1rem between fields, 1.25rem section padding, 1.5rem column gap. There is more space above a heading than below it.

## Elevation & Depth

The page is flat. Only two things lift:
- The tape is paper resting on the desk, with two soft drop shadows.
- The form section being edited lifts (Raised Desk plus a soft shadow) and settles back when focus leaves.

### Shadow Vocabulary
- **Paper on desk** (`filter: drop-shadow(0 1px 1px rgb(29 29 27 / .06)) drop-shadow(0 10px 22px rgb(29 29 27 / .1))`): the tape and the report.
- **Active section** (`box-shadow: 0 1px 2px rgb(29 29 27 / .05), 0 8px 20px rgb(29 29 27 / .07)`): `.sheet-section:focus-within` only.

## Shapes

- Controls have 6px corners and sections have 10px.
- The tape and report have serrated tear edges: a CSS mask with 12px teeth on the top and bottom. Print removes them.
- Rules are 1px. Dashed rules divide the totals and the checks on paper.

## Components

### Buttons
- **Primary:** Carbon Ink with paper text, 6px corners, 2.5rem tall, semibold, with a leading 16px icon. Hover lightens it to #3a3a36.
- **Quiet:** transparent with a 1px Desk Rule border. Hover shows an ink border on Raised Desk.
- **Remove row:** an icon-only 40px square in Ink 3 that turns Red Ribbon on Ribbon Wash at hover, with an aria-label naming the row.
- Disabled buttons drop to 55% opacity with a not-allowed cursor.

### Inputs / Fields
- **Style:** white well with a 1px Desk Rule border and 6px corners. Money uses figures type, and Indian grouping is applied when the field is left (85000 becomes 85,000).
- **Focus:** a 2px ink outline.
- **Error:** Red Ribbon border, `aria-invalid`, and a message with an icon under the field. It appears once the field has been visited or a save was attempted.

### The Tape (signature)
- Paper with tear edges and a header carrying the case serial and the date.
- Each entry has three parts: a caption in Ink 2, the formula in small mono on the left, and the result on the right with a fixed operator column.
- Replaced lines are struck through with no operator. Declining income prints in red with its reason.
- A dashed rule leads to "Qualifying monthly income", then the starred total.
- The underwriter's tape adds DTI, the benchmark percentiles with their source, the payslip check, the checks list (warning, note and passed marks) and the status line.
- **Motion:** a new line feeds in over 160ms with `cubic-bezier(0.16, 1, 0.3, 1)` (−6px, from 35% opacity). It is turned off under `prefers-reduced-motion`. Nothing else animates.

### Navigation
- The top bar sits on the desk under a 1px rule. The brand uses a receipt icon.
- The two role links underline the current section and set `aria-current="page"`.

## Do's and Don'ts

### Do:
- **Do** print the formula beside every computed figure, on the tape and in the report.
- **Do** right-align money and keep it tabular, so columns line up to the paisa.
- **Do** pair every state colour with a mark: a check, a dashed circle or a strike-through.
- **Do** give every case and every saved snapshot a serial (APP-1004, #2).

### Don't:
- **Don't** use Red Ribbon for buttons, links or decoration.
- **Don't** put inputs on paper or results on the bare desk.
- **Don't** add gradients, glass, coloured side stripes, hard offset shadows or kicker labels above headings.
- **Don't** animate anything except the tape's paper feed.
