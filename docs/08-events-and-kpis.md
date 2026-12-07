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

