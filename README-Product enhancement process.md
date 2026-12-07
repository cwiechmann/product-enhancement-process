# Product enhancement process: build README for agents

Purpose: this document tells an agent (or engineer) how to build the revenue-driven product enhancement process on Workato. It is a specification, not a discussion. Owner: Chris Wiechmann, Solutions Consulting DACH.

How to read it:
- **DECIDED** means agreed and to be implemented as written.
- **PROPOSED** means a suggested design that has not been confirmed. Implement it only if told to, and keep it easy to change.
- **ILLUSTRATIVE** numbers are placeholders. Never hard-code them. Read every weight, threshold and cut-off from the configuration table (section 8).
- **OPEN** items are in section 14. Do not invent answers. Ask, or leave a clearly named configuration switch.

## 1. What the process does

Sales, SC and CS record what a missing product capability blocks. Each blocker is tied to one Salesforce opportunity. Similar blockers are grouped under one deduplicated capability gap. The gap collects revenue from its blockers and gets a score. Product only sees gaps that have enough revenue behind them (or an exception) and decides what to do.

Two Jira record types hold the data:
- **Opp-Gap**: evidence. One missing capability blocking one opportunity or renewal. No score.
- **Product Gap**: the deduplicated capability gap. Aggregates its Opp-Gaps and carries the score.

"Product Enhancement" is not a record type. It only describes a qualified Product Gap. Do not create it.

## 2. Systems and responsibilities (DECIDED unless marked)

| System | Role |
|---|---|
| Salesforce | Source of revenue facts. Opportunity ID, ARR, stage and probability, close date, account current annual ARR, account flagship flag. Revenue is synced, never typed by users. |
| Jira | System of record for Opp-Gaps, Product Gaps, statuses, decisions. Existing engineering projects stay untouched. |
| Workato workflows | Orchestration: Salesforce sync, matching flow, status transitions, rollups, score recalculation, qualification evaluation, notifications, engineering summary comment. |
| Workato agent(s) | Conversational submission, evidence questions, semantic matching, confidence scoring, summary refinement, effort estimate, strategic theme proposal. |
| Workato Data Tables | Configuration table and KPI event log (DECIDED storage). |
| Submission channel and ambassador interface | NOT decided. Keep them behind a thin interface so the channel can change. |

## 3. Data model

Field names are PROPOSED. Types are Jira-agnostic. "Set by" shows who may write the field.

### 3.1 Opp-Gap

| Field | Type | Source / set by |
|---|---|---|
| key | Jira key | Jira |
| summary | text | submitter, agent-assisted |
| description | text | submitter, original wording never overwritten |
| parent_product_gap | link or parent | workflow, when attached |
| opportunity_id | Salesforce ID | submitter selects, workflow validates |
| account_id | Salesforce ID | derived from the opportunity |
| arr_basis | number | Salesforce sync (see 14.2 for the ARR field) |
| stage, stage_probability | text, number | Salesforce sync |
| close_date | date | Salesforce sync |
| gap_type | enum: NEW_LOGO, EXPANSION, CHURN_RISK, LOST_DEAL | submitter, agent-assisted |
| severity | enum: BLOCKER, MAJOR, COMPETITIVE_DISADVANTAGE, NICE_TO_HAVE | derived from evidence answers (3.4) |
| ev_stated_requirement | boolean + text | submitter via agent |
| ev_workaround | boolean + text | submitter via agent |
| ev_proceeds_without | boolean | submitter via agent |
| severity_justification | text | required when severity is BLOCKER |
| flagship | boolean | derived from the Salesforce account at calculation time |
| counted_amount | number | workflow (see section 5) |
| match_band | enum HIGH, MEDIUM, LOW | agent |
| agent_top_candidate, submitter_pick | Product Gap keys | agent, submitter |
| status | see 3.3 | workflow |
| rejection_reason | enum + text | ambassador |

### 3.2 Product Gap

| Field | Type | Source / set by |
|---|---|---|
| key | Jira key | Jira |
| summary | text | agent proposes, ambassador or Product may edit |
| ai_summary | text | agent, versioned, derived from child Opp-Gaps, customer-neutral |
| product_notes | text | humans only, never overwritten by the agent |
| revenue_impact (weighted revenue) | number | workflow rollup |
| revenue_split_pipeline, revenue_split_installed, revenue_split_lost | number | workflow rollup |
| opp_gap_count, account_count, flagship_account_count | number | workflow rollup |
| effort_size | enum S, M, L, XL | agent estimate first, Product override |
| effort_set_by | enum AI, PRODUCT | workflow |
| strategic_theme | enum from Product-owned list | agent proposes, Product confirms |
| strategic_multiplier | number | derived from the theme via configuration |
| score | number | workflow |
| qualification_path | enum THRESHOLD, FLAGSHIP, STRATEGIC, LARGE_DEAL, SECURITY_COMPLIANCE, QUICK_WIN | workflow, recorded at qualification |
| security_compliance_flag + justification | boolean + text | submitter |
| decision | enum COMMITTED, PLANNED, BACKLOG, DECLINED | Product |
| decision_reason | text | Product, mandatory |
| engineering_ticket | link | Product, when COMMITTED |
| status | see 3.3 | workflow, Product |

### 3.3 Statuses and transitions

**Opp-Gap** (DECIDED statuses; Rejected added for the reject path)

| From | To | Trigger |
|---|---|---|
| (created) | Open | HIGH confidence and submitter confirms; created already attached |
| (created) | Pending review | MEDIUM or LOW confidence, or HIGH confidence with submitter disagreement |
| Pending review | Open | Ambassador attaches it to an existing or newly created Product Gap |
| Pending review | Rejected | Ambassador rejects, reason mandatory |
| Open | Won or Lost | Salesforce opportunity closes |
| Open, Won, Lost | Released | Parent Product Gap is delivered (see 14.5) |

Rules: only Open, Won and Lost Opp-Gaps count toward revenue. Pending review and Rejected never count. An Opp-Gap is never deleted. It keeps its history and the submitter can always see it. A churn-risk Opp-Gap is created as Open (see 14.4 for validation).

**Product Gap** (DECIDED): Watchlist, Qualified, Decided (decision = COMMITTED, PLANNED, BACKLOG or DECLINED, with reason).
- A Product Gap is created only when an ambassador confirms that no existing gap matches. Never create a Product Gap in advance for an unconfirmed submission.
- Watchlist to Qualified: automatic (section 7). Qualified to Decided: Product only. No automatic demotion.
- Product is not involved before Qualified.

### 3.4 Severity derivation (DECIDED principle, ILLUSTRATIVE weights)

The submitter does not pick severity freely. The agent asks three questions and derives the level:
1. Is it a stated requirement (RFP item, written requirement, legal or security must-have)?
2. Is there a workaround, and what does it cost?
3. Would the deal or renewal proceed without it?

| Level | Meaning | Weight |
|---|---|---|
| BLOCKER | Cannot proceed without it; no workaround | 1.0 |
| MAJOR | Deal at risk; workaround is costly | 0.6 |
| COMPETITIVE_DISADVANTAGE | A competitor has it; influences but does not decide | 0.3 |
| NICE_TO_HAVE | Mentioned in passing; no effect on the decision | 0.1 |

A BLOCKER needs a one-line justification. Store the three answers on the Opp-Gap. Severity does not apply to LOST_DEAL.

## 4. Process flows

### 4.1 Submit and match (agent plus workflow)
1. Submitter describes the blocker and selects the opportunity. The workflow validates it exists and pulls ARR, stage, probability, close date, account, flagship flag from Salesforce. Ask only for missing opportunity or description information. Keep the pre-check minimal.
2. Agent asks the three evidence questions and derives severity. Agent proposes gap_type.
3. Agent searches existing Product Gaps (all statuses: open, shipped, declined) and pending Opp-Gaps by meaning. Use the matching spec in section 6.
4. Route by confidence band:
   - HIGH: show the top candidate pre-selected ("same problem as X?"). Yes: create the Opp-Gap as Open, attached. No: create as Pending review.
   - MEDIUM: show 3 to 5 candidates with the reason each matches. The submitter's pick is only a proposal. Create the Opp-Gap as Pending review and store both the pick and the agent's top candidate. The ambassador validates.
   - LOW: create the Opp-Gap as Pending review with no parent.
5. Notify the submitter of the outcome, with a link to the Opp-Gap.
6. Log events (section 10).

### 4.2 Ambassador decision (Pending review only)
The ambassador sees: the submission, the agent's top candidates with reasons, the submitter's pick (if any), and an agent-drafted summary for a possible new gap. Actions:
- Attach to an existing Product Gap, or
- Create a new Product Gap (agent drafts the summary) and attach, or
- Reject with a reason (single transition; reason from a short list plus free text).

Reminders for stale items. Auto-expiry behaviour is OPEN (see 14). A rejected item stays visible to the submitter with the reason.

### 4.3 Recalculation (workflow, event-driven)
Recalculate a Product Gap whenever: an Opp-Gap is attached, changes status, or its Salesforce data changes; effort changes; the strategic theme changes; or configuration changes. Write rollups, score and the qualification check in one transaction so the numbers never disagree. Throttle updates to the engineering summary comment (section 9).

### 4.4 Summary refinement (agent)
With each attached Opp-Gap, update `ai_summary` so it describes the capability gap as completely as possible. Rules: derive it from the child Opp-Gaps, keep it customer-neutral (no customer names or ARR), version every change so a bad rewrite can be rolled back, never touch `product_notes`. Re-embed the summary after each update.

### 4.5 Qualification and decision
See section 7. After qualification, Product reviews the gap, confirms effort (override allowed) and decides. When COMMITTED, Product links an engineering ticket and the workflow starts maintaining the summary comment.

### 4.6 Release (DECIDED principle)
When a Product Gap is delivered, all its Opp-Gaps are Released automatically. No separate delivered or closed flow is modelled. At release, write a snapshot of revenue impact and split to the event log (basis for the delivered-value report). The signal that a gap is delivered is OPEN (14.5).

## 5. Calculation specification

All parameters come from the configuration table. Values below are ILLUSTRATIVE.

```
for each Opp-Gap o attached to the Product Gap with status in {Open, Won, Lost}:
    base          = o.arr_basis
                    CHURN_RISK: the account's current annual ARR,
                                counted once per account per Product Gap
    severity_w    = SEVERITY[o.severity]          (1.0 / 0.6 / 0.3 / 0.1)
                    LOST_DEAL: 1.0 (severity does not apply)
    stage_f       = NEW_LOGO / EXPANSION, status Open: o.stage_probability
                    NEW_LOGO / EXPANSION, status Won : WON_FACTOR (0.5)
                    CHURN_RISK                       : 1.0
                    LOST_DEAL                        : 1.0
    flagship_f    = FLAGSHIP_FACTOR (1.5) if account is flagship else 1.0
    o.counted     = base * severity_w * stage_f * flagship_f

weighted_revenue = sum(o.counted)
score            = weighted_revenue * strategic_multiplier / EFFORT_VALUE[effort_size]
                   (S=1, M=3, L=5, XL=8)
```

Rules:
- Lost deals count at full ARR for a trailing window (12 months, OPEN: 14.6). Won deals keep their original severity and count until Release. Open deals use the Salesforce stage probability, so later stages count more.
- No renewal-timing multiplier and no horizon window (customer contracts run 12 months). No confidence term in the score. Do not add them.
- If one account has several churn-risk Opp-Gaps on the same Product Gap, count its current ARR once. Use the highest severity among them (PROPOSED).
- Report revenue split by type: pipeline (Open new logo and expansion), installed base (Won, churn risk), lost deals.
- `strategic_multiplier` is 1.0 when no theme is set. Effort sizes map through the configuration table.
- Recalculation must be idempotent. Same inputs, same score.
- Round for display only; keep full precision internally.

### Test case (ILLUSTRATIVE parameters above)

| Opp-Gap | Type | Basis | Severity | Stage factor | Flagship | Expected counted |
|---|---|---|---|---|---|---|
| A | NEW_LOGO, Open (stage probability 0.5) | 200k | BLOCKER 1.0 | 0.5 | 1.5 | 150k |
| B | EXPANSION, Open (0.6) | 100k | COMPETITIVE_DISADVANTAGE 0.3 | 0.6 | 1.0 | 18k |
| C | NEW_LOGO, Won | 300k | MAJOR 0.6 | 0.5 | 1.0 | 90k |
| D | CHURN_RISK | 400k | MAJOR 0.6 | 1.0 | 1.0 | 240k |
| E | LOST_DEAL | 150k | n/a | 1.0 | 1.0 | 150k |

Expected: weighted_revenue = 648k (pipeline 168k, installed base 330k, lost 150k). With effort M (3) and strategic multiplier 1.0, score = 216. Also test: a pending or rejected Opp-Gap adds 0; an Opp-Gap in the same account is counted once for churn risk; after Release the counted amounts stop contributing.

## 6. Matching specification

- **Index**: Product Gaps (all statuses, including shipped and declined, with their decisions and reasons) and pending Opp-Gaps. The entry text is the `ai_summary` plus structured fields (connector or product area, capability type). Jira stays authoritative; the index is a derived copy synced on create, update and transition, with a nightly reconcile. PROPOSED.
- **Retrieval**: hybrid. Structured pre-filter, then semantic match, then optional LLM rerank of the top 5 to 10. Use multilingual embeddings (requests arrive in several languages).
- **Confidence per candidate** (PROPOSED composition): semantic similarity; an LLM judgement on whether it is the same underlying capability gap; agreement on structured fields; margin to the next-best candidate. Output a band using two cut-offs from configuration: `match_high_cutoff`, `match_low_cutoff`. Set them by backtest on historical requests known to be duplicates (target precision for HIGH, for example 95 percent or better).
- **Never silently auto-merge.** Every match is confirmed by the submitter (HIGH) or an ambassador (MEDIUM, LOW).
- **Show candidates with the reason** they match, status, and attached revenue. Show shipped or declined candidates with their outcome so the user learns that a capability may already exist or was declined.
- **Agent output contract** (PROPOSED): a structured object with `band`, `top_candidate_key`, `candidates` (key, score, reason), `proposed_severity`, `proposed_gap_type`, `proposed_summary_for_new_gap`.
- **Evaluate** with a golden set built from past duplicate-linked requests. Track precision, recall, ambassador corrections.

## 7. Qualification specification

A Product Gap in Watchlist becomes Qualified when `weighted_revenue >= T` (revenue, not the number of opportunities), or when any exception applies. Evaluate on every recalculation. Record `qualification_path`.

| Exception | Rule | Source |
|---|---|---|
| Flagship account | At least one attached Opp-Gap belongs to a flagship account | Salesforce flag, automatic |
| Strategic theme | The gap has a theme from the Product-owned list | Agent proposes, Product confirms |
| Large single deal | One attached opportunity's ARR exceeds `large_deal_limit` | Salesforce ARR, automatic |
| Security or compliance | Submitter flag with justification | Submitter; the agent may challenge an unsupported justification |
| Quick win | `effort_size` at or below `quick_win_max_size` and `weighted_revenue >= quick_win_bar` | Effort estimate, automatic |

Rules: any one is sufficient. An exception only lets the gap through to Product. It does not change the score. No automatic demotion once Qualified, even if the reason disappears.

## 8. Configuration table (Workato Data Table, DECIDED storage)

One row per parameter, versioned, with owner and valid-from date. Every calculation and event stores the configuration version. Parameters:

`severity_weight_blocker|major|competitive|nice`, `won_factor`, `flagship_factor`, `strategic_multiplier_by_theme`, `effort_value_by_size`, `revenue_threshold_T`, `large_deal_limit`, `quick_win_max_size`, `quick_win_bar`, `match_high_cutoff`, `match_low_cutoff`, `lost_deal_window_months`, `ambassador_reminder_days`.

Changing configuration triggers recalculation. Changes are made by the process owner and are auditable.

## 9. Engineering ticket integration (DECIDED)

Goal: minimal impact on engineering. When Product links an engineering ticket to a Product Gap (status COMMITTED):
- Create the issue link (works on any issue type).
- Post **one** summary comment from a service account and **edit it in place** on change; never add new comments. Optionally set one label such as `customer-demand`.
- No new fields, issue types, workflows or screens on any engineering project.
- Content: aggregates only, no customer names or per-deal ARR.

Template:
```
Customer demand (synced from Product Gap PG-123, updated <date>)
Weighted revenue: <total> (pipeline <x>, installed base <y>, lost <z>)
<n> opportunities across <m> accounts, <k> flagship
Score <s>, effort <size> (set by <AI|Product>)
Strategic theme: <theme>
Details: PG-123
```
Update on meaningful change and at most once a day. If the link is removed, mark the comment "link removed" and do not delete it. If one engineering ticket links to several Product Gaps, sum across them and count each opportunity once. Product and GTM see full detail (customers, opportunities) on the Product Gap. Engineers' Jira permissions on the Product Gap are OPEN.

## 10. Event log and KPIs (storage DECIDED: Workato Data Tables; field design PROPOSED)

Log every decision as an event, from day one, because the matching KPIs cannot be reconstructed later.

Event fields: `event_id`, `timestamp`, `event_type`, `opp_gap_key`, `product_gap_key`, `actor_type` (submitter, agent, ambassador, product, system), `match_band`, `candidate_keys`, `agent_top_candidate`, `submitter_pick`, `decision`, `reason`, `score`, `weighted_revenue`, `config_version`, `payload`.

Event types: `submission_created`, `match_suggested`, `pick_made`, `ambassador_decision`, `opp_gap_attached`, `product_gap_created`, `score_recalculated`, `qualified` (with path), `decided`, `engineering_linked`, `released` (with revenue snapshot), `config_changed`.

KPIs (DECIDED set):
- Ambassador queue size and time to decision.
- Share auto-attached at HIGH confidence; how often ambassadors correct a pick.
- Gaps qualified per exception path; share Product declines.
- Time from Qualified to decision.
- Delivered value: revenue snapshot at release, plus opportunities that were open at release and were later won in Salesforce.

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

## 13. Delivery order (PROPOSED)

1. Foundation: confirm Jira issue types, statuses and link or parent behaviour with the Jira admins; Salesforce sync; configuration table; event log.
2. Backtest on past requests to set T, severity weights, cut-offs and the quick-win bar.
3. Pilot in one region or product area.
4. Full rollout, first quarterly recalibration, first delivered-value report.

## 14. Open items (do not guess)

1. Process owner for workflows, agent and configuration.
2. Which Salesforce field is the opportunity ARR to use, and where the account's current annual ARR and flagship flag live.
3. Flagship list: owner and one global definition. Is the threshold bypass needed on top of the flagship factor (it rewards flagship twice)?
4. Who validates churn-risk flags.
5. How "Product Gap is delivered" is signalled (engineering ticket Done, or Product marks it). Also how Opp-Gaps are handled when a Product Gap is DECLINED (PROPOSED: Release them with the reason and notify the submitters).
6. Lost deals: count for 12 months (current) or until delivery?
7. Strategic themes: initial list and Product-side owner.
8. Ambassadors: who they are, target time to decide (illustrative 2 business days), and what happens to stale Pending review items.
9. Values for every illustrative parameter, to be set by backtest.
10. Jira admin confirmation: two issue types and statuses, attaching an Opp-Gap after creation, automated rollups, permissions for engineers viewing the Product Gap.
11. Submission channel and ambassador interface.
12. Tie-breaking rule for equal scores.
13. Pilot scope and start date.
