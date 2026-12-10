# Product Enhancement Process

Sales, Solution Consulting and Customer Success lose deals and risk renewals because the product lacks a capability. Today that knowledge is scattered. This project builds, on Workato, a process that collects it, ties it to money, and shows Product only the gaps that are worth deciding on.

Owner: Chris Wiechmann, Solutions Consulting DACH.

## What the process does

1. **Record a blocker.** Someone describes what a missing capability blocks, tied to one Salesforce opportunity or renewal. This is an **Opp-Gap** (the evidence, with no score of its own).
2. **Match it.** The process looks for a similar, already known problem. Similar blockers are grouped under one deduplicated **Product Gap**. If the match is uncertain, an ambassador decides: attach, create a new Product Gap, or reject.
3. **Score it.** The Product Gap collects the revenue of its Opp-Gaps, taken from Salesforce and never typed by hand, and gets a score from revenue, severity, deal stage, flagship accounts, strategic theme and effort.
4. **Qualify it.** Product only sees a gap when enough revenue stands behind it, or when an exception applies: a flagship account, a strategic theme, one very large deal, a security or compliance reason, or a quick win.
5. **Decide and deliver.** Product confirms effort and theme and decides. Engineering gets one summary comment on its ticket. When the gap is delivered, its Opp-Gaps are released and the submitters are told.

Two Workato data tables (Opp-Gaps and Product Gaps) are the system of record, and the dashboards read them directly. Jira is kept in sync for the fields people need there. Salesforce is the source of revenue facts and is only read. Every number that steers the score (weights, cutoffs, the revenue threshold) lives in one versioned configuration table, never inside a recipe.

## How it is delivered, in four phases

| Phase | What it covers |
|---|---|
| **P1 Foundation** | The Opp-Gap and Product Gap data tables, the configuration table, the event log, the Salesforce sync and the Jira sync (with sync back). |
| **P2 Backtest** | The matching, scoring and qualification functions, and a golden set of past cases, to set the real values from evidence. |
| **P3 Pilot** | The submission Genie, the ambassador and Product decisions, the recalculation worker and the engineering comment, in one region or product area. |
| **P4 Full rollout** | Release, the KPI report, the first recalibration and the delivered-value report. |

Each phase is approved on the map before anything in it is built. Approving a phase approves exactly what the map shows for it; if a step in that phase changes later, it needs approval again.

## How this project is run

The design is made by AI agents (PM, architect, developer, QA) and reviewed by people on the **build map**, the page you are reading this on.

- **Story** shows every step, who decides, and what writes to a real system.
- **Blueprint** lists the Workato recipes, steps and actions behind it.
- **QA and tests** shows the test cases and their last results.
- Open questions are answered on the map, one by one. Nothing is built for a phase until its questions are answered and the phase is approved.
- The agents propose defaults, but decisions such as names, owners and rules are asked first and are yours to make.

## Ground rules

- Illustrative numbers in the specification are placeholders. Real values come from the backtest and are written to the configuration table by the process owner.
- Notifications to people are drafts until the process owner switches them on.
- Nothing from the earlier prototype in the same workspace is reused or touched. Everything is built fresh in one Workato project, split into the folders `engine/`, `agents/` and `app/`.
- The pages (configuration, ambassador queue, Product decisions, KPI dashboard) are built by hand in the Workato Workflow App editor from page specs on the map.

## Where things are

- [`docs/`](docs/): the specification, one file per topic. Start with `01-overview-and-systems.md`.
- [`docs/open-items.md`](docs/open-items.md): the decisions still open when the specification was written.
- [`AGENTS.md`](AGENTS.md): the guide the agents follow, with guardrails.
- [`PROJECT_LOG.md`](PROJECT_LOG.md): what was decided and built, step by step.
