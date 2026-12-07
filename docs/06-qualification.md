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

