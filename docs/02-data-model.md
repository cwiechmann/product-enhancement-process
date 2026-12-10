## 3. Data model

Field names are PROPOSED. Both record types live in Workato data tables (system of record) and are synced to Jira, with a sync back (section 2). "Set by" shows who may write the field.

**Identity:** every row is identified by its data table **Record ID**. Links between records (parent Product Gap, candidates, picks) store Record IDs. `jira_key` is a separate field, empty until the record is synced to Jira. A new Opp-Gap has no `jira_key` until it is approved or auto-attached.

### 3.1 Opp-Gap

| Field | Type | Source / set by |
|---|---|---|
| record_id | data table Record ID | data table |
| jira_key | Jira key | sync, once the Opp-Gap is attached |
| summary | text | submitter, agent-assisted |
| description | text | submitter, original wording never overwritten |
| parent_product_gap | Product Gap Record ID | workflow, when attached |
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
| agent_top_candidate, submitter_pick | Product Gap Record IDs | agent, submitter |
| status | see 3.3 | workflow |
| rejection_reason | enum + text | ambassador |

### 3.2 Product Gap

| Field | Type | Source / set by |
|---|---|---|
| record_id | data table Record ID | data table |
| jira_key | Jira key | sync |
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

