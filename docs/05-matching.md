## 6. Matching specification

- **Index**: Product Gaps (all statuses, including shipped and declined, with their decisions and reasons) and pending Opp-Gaps. The entry text is the `ai_summary` plus structured fields (connector or product area, capability type). Jira stays authoritative; the index is a derived copy synced on create, update and transition, with a nightly reconcile. PROPOSED.
- **Retrieval**: hybrid. Structured pre-filter, then semantic match, then optional LLM rerank of the top 5 to 10. Use multilingual embeddings (requests arrive in several languages).
- **Confidence per candidate** (PROPOSED composition): semantic similarity; an LLM judgement on whether it is the same underlying capability gap; agreement on structured fields; margin to the next-best candidate. Output a band using two cut-offs from configuration: `match_high_cutoff`, `match_low_cutoff`. Set them by backtest on historical requests known to be duplicates (target precision for HIGH, for example 95 percent or better).
- **Never silently auto-merge.** Every match is confirmed by the submitter (HIGH) or an ambassador (MEDIUM, LOW).
- **Show candidates with the reason** they match, status, and attached revenue. Show shipped or declined candidates with their outcome so the user learns that a capability may already exist or was declined.
- **Agent output contract** (PROPOSED): a structured object with `band`, `top_candidate_key`, `candidates` (key, score, reason), `proposed_severity`, `proposed_gap_type`, `proposed_summary_for_new_gap`.
- **Evaluate** with a golden set built from past duplicate-linked requests. Track precision, recall, ambassador corrections.

