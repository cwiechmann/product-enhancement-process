# Agent guide: product enhancement process

Purpose: this repo specifies the revenue-driven product enhancement process to be built on Workato. The specification is in `docs/`. It is a specification, not a discussion. Owner: Chris Wiechmann, Solutions Consulting DACH.

## How to read the spec

- **DECIDED** means agreed and to be implemented as written.
- **PROPOSED** means a suggested design that has not been confirmed. Implement it only if told to, and keep it easy to change.
- **ILLUSTRATIVE** numbers are placeholders. Never hard-code them. Read every weight, threshold and cut-off from the configuration table (section 8, `docs/04-scoring-and-config.md`).
- **OPEN** items are in `docs/open-items.md` (section 14). Do not invent answers. Ask, or leave a clearly named configuration switch.

Section numbers are kept across files, so references such as "section 5" or "14.2" still resolve.

## Which file to read

| Task | Read |
|---|---|
| What the process is, which systems do what | `docs/01-overview-and-systems.md` (sections 1-2) |
| Data model (data table fields, Jira sync), statuses, transitions, severity | `docs/02-data-model.md` (section 3) |
| Submit, match, ambassador decision, recalculation, release | `docs/03-flows.md` (section 4) |
| Score, revenue rollup, test case, configuration parameters | `docs/04-scoring-and-config.md` (sections 5, 8) |
| Matching and confidence bands | `docs/05-matching.md` (section 6) |
| Qualification and exceptions | `docs/06-qualification.md` (section 7) |
| Engineering ticket summary comment | `docs/07-engineering-integration.md` (section 9) |
| Event log and KPIs | `docs/08-events-and-kpis.md` (section 10) |
| Delivery order | `docs/09-delivery-plan.md` (section 13) |
| Anything unclear or undecided | `docs/open-items.md` (section 14) |

## 11. Guardrails

- Revenue comes from Salesforce. Reject user-typed revenue.
- Never delete an Opp-Gap. Never overwrite the submitter's original text or the human `product_notes`.
- Never create a Product Gap without ambassador confirmation. Never auto-merge.
- Never put customer names or per-deal ARR into engineering tickets.
- Pending review and Rejected Opp-Gaps never count toward revenue.
- Keep everything configurable. No hard-coded weights, thresholds or cut-offs.
- Make workflows idempotent and re-runnable. Log failures and retry. A failed Salesforce or Jira call must not leave rollups inconsistent.
- Draft external messages for review rather than sending them. Confirm before bulk edits or deletions.

## 12. Rejected ideas (do not implement)

A separate Product Enhancement record type; renaming Product Gap; creating Product Gaps in advance for unconfirmed submissions; a data-table inbox for submissions; a human validation step for every submission; a second Opp-Gap created at renewal for a won deal; a renewal-timing multiplier or horizon window; a confidence term in the score; Product review or sampling as a severity control; a separate delivered or closed flow.

