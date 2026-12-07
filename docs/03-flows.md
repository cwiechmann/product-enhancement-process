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

