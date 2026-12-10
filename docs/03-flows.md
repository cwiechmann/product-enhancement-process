## 4. Process flows

### 4.1 Submit and match (agent plus workflow)
1. Submitter describes the blocker and selects the opportunity. The workflow validates it exists and pulls ARR, stage, probability, close date, account, flagship flag from Salesforce. Ask only for missing opportunity or description information. Keep the pre-check minimal.
2. Agent asks the three evidence questions and derives severity. Agent proposes gap_type.
3. Agent searches existing Product Gaps (all statuses: open, shipped, declined) and pending Opp-Gaps by meaning. Use the matching spec in section 6.
4. Route by confidence band:
   - HIGH: show the top candidate pre-selected ("same problem as X?"). Yes: create the Opp-Gap as Open, attached. No: create as Pending review.
   - MEDIUM: show 3 to 5 candidates with the reason each matches. The submitter's pick is only a proposal. Create the Opp-Gap as Pending review and store both the pick and the agent's top candidate. The ambassador validates.
   - LOW: create the Opp-Gap as Pending review with no parent.
5. Notify the submitter of the outcome, with a link to the Opp-Gap. A new Opp-Gap exists only in the Opp-Gap data table. It is synced to Jira only when it is attached (HIGH match confirmed here, or the ambassador decision in 4.2); see 4.7.
6. Log events (section 10).

### 4.2 Ambassador decision (Pending review only)
The ambassador sees: the submission, the agent's top candidates with reasons, the submitter's pick (if any), and an agent-drafted summary for a possible new gap. Actions:
- Attach to an existing Product Gap, or
- Create a new Product Gap (agent drafts the summary; created in the Product Gap data table and synced to Jira) and attach, or
- Reject with a reason (single transition; reason from a short list plus free text).

Reminders for stale items. Auto-expiry behaviour is OPEN (see 14). A rejected item stays visible to the submitter with the reason.

### 4.3 Recalculation (workflow, event-driven)
Recalculate a Product Gap whenever: an Opp-Gap is attached, changes status, or its Salesforce data changes; effort changes; the strategic theme changes; or configuration changes. Write rollups, score and the qualification check to the Product Gap data table in one transaction so the numbers never disagree. Scoring reads and writes only the data tables, never Jira. Throttle updates to the engineering summary comment (section 9).

### 4.4 Summary refinement (agent)
With each attached Opp-Gap, update `ai_summary` so it describes the capability gap as completely as possible. Rules: derive it from the child Opp-Gaps, keep it customer-neutral (no customer names or ARR), version every change so a bad rewrite can be rolled back, never touch `product_notes`. Re-embed the summary after each update.

### 4.5 Qualification and decision
See section 7. After qualification, Product reviews the gap, confirms effort (override allowed) and decides. When COMMITTED, Product links an engineering ticket and the workflow starts maintaining the summary comment.

### 4.6 Release (DECIDED principle)
When a Product Gap is delivered, all its Opp-Gaps are Released automatically. No separate delivered or closed flow is modelled. At release, write a snapshot of revenue impact and split to the event log (basis for the delivered-value report). The signal that a gap is delivered is OPEN (14.5).

### 4.7 Jira sync (DECIDED principle)
The two data tables are the system of record. Jira is kept in sync, and a sync back brings Jira changes into the tables. The sync mappings define which fields go which way; there is no separate ownership table.
- **Product Gap:** synced to Jira when it is created in its data table. The Jira key is stored in `jira_key`.
- **Opp-Gap:** not in Jira while Pending review or Rejected. When it is attached (auto-attached on a confirmed HIGH match, or attached or created-and-attached by the ambassador), its required fields are synced to Jira and `jira_key` is stored.
- **Sync back (both types):** changes made in Jira (status, assignee, comments and similar, as the mappings define) update the table row.
- Rows are matched by Record ID and `jira_key`, never by summary. The sync is idempotent: an unchanged value is not written again, so a sync does not trigger itself.
- Scoring, matching, the dashboards and the other flows depend only on the tables. A failed or delayed sync is retried and logged (section 10) and does not block them.
