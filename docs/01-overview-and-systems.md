## 1. What the process does

Sales, SC and CS record what a missing product capability blocks. Each blocker is tied to one Salesforce opportunity. Similar blockers are grouped under one deduplicated capability gap. The gap collects revenue from its blockers and gets a score. Product only sees gaps that have enough revenue behind them (or an exception) and decides what to do.

Two record types hold the data. They live in two Workato data tables and are synced to Jira (see section 2):
- **Opp-Gap**: evidence. One missing capability blocking one opportunity or renewal. No score.
- **Product Gap**: the deduplicated capability gap. Aggregates its Opp-Gaps and carries the score.

"Product Enhancement" is not a record type. It only describes a qualified Product Gap. Do not create it.

## 2. Systems and responsibilities (DECIDED unless marked)

| System | Role |
|---|---|
| Salesforce | Source of revenue facts. Opportunity ID, ARR, stage and probability, close date, account current annual ARR, account flagship flag. Revenue is synced, never typed by users. |
| Workato Data Tables (Opp-Gaps, Product Gaps) | System of record for Opp-Gaps and Product Gaps: all fields, statuses, decisions, calculated values. Each row is identified by its data table Record ID. Process dashboards read these tables directly. |
| Jira | Synced copy of the fields people need in Jira, so it needs few custom fields. A new Opp-Gap lives only in its table until it is approved or auto-attached to a Product Gap; then its required fields are synced to Jira. A Product Gap is synced to Jira from the start. Jira changes (status, assignee, comments and similar) are synced back to the tables, for both types. What each side writes is defined by the sync mappings. Existing engineering projects stay untouched. |
| Workato workflows | Orchestration: Salesforce sync, matching flow, status transitions, rollups, score recalculation, qualification evaluation, notifications, engineering summary comment. |
| Workato agent(s) | Conversational submission, evidence questions, semantic matching, confidence scoring, summary refinement, effort estimate, strategic theme proposal. |
| Workato Data Tables (other) | Configuration table and KPI event log (DECIDED storage). |
| Submission channel and ambassador interface | NOT decided. Keep them behind a thin interface so the channel can change. |

