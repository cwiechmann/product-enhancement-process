## 6. Matching specification

- **Index**: Product Gaps only (all statuses, including shipped and declined, with their decisions and reasons) (Opp-Gaps are not indexed, decided v21). The entry text is the `ai_summary` plus structured fields (connector or product area, capability type). Jira stays authoritative; the index is a derived copy synced on create, update and transition, with a nightly reconcile. PROPOSED.
- **Retrieval**: hybrid. Structured pre-filter, then one semantic search of the Knowledge base by Workato with the relevant Opp-Gap fields; its confidence score is used as is (no separate LLM judgement, decided v31; the KB's rerank flag only if the backtest shows it helps). Use multilingual embeddings (requests arrive in several languages).
- **Confidence per candidate** (PROPOSED composition): the Knowledge base's confidence score for the hit; the matching text is shown as the reason. Output a band using two cut-offs from configuration: `match_high_cutoff`, `match_low_cutoff`. Set them by backtest on historical requests known to be duplicates (target precision for HIGH, for example 95 percent or better).
- **Auto-attach only on HIGH.** A HIGH match is attached automatically (decided v21: no confirmation; the submitter and ambassadors are told, and an ambassador can detach it). MEDIUM: the submitter picks, an ambassador validates. LOW: an ambassador creates a new Product Gap or rejects.
- **Show candidates with the reason** they match, status, and attached revenue. Show shipped or declined candidates with their outcome so the user learns that a capability may already exist or was declined.
- **Agent output contract** (PROPOSED): a structured object with `band`, `top_candidate_key`, `candidates` (key, score, reason), `proposed_severity`, `proposed_gap_type`, `proposed_summary_for_new_gap`.
- **Evaluate** with a golden set built from past duplicate-linked requests. Track precision, recall, ambassador corrections.

