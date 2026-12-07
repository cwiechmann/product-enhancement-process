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

## 8. Configuration table (Workato Data Table, DECIDED storage)

One row per parameter, versioned, with owner and valid-from date. Every calculation and event stores the configuration version. Parameters:

`severity_weight_blocker|major|competitive|nice`, `won_factor`, `flagship_factor`, `strategic_multiplier_by_theme`, `effort_value_by_size`, `revenue_threshold_T`, `large_deal_limit`, `quick_win_max_size`, `quick_win_bar`, `match_high_cutoff`, `match_low_cutoff`, `lost_deal_window_months`, `ambassador_reminder_days`.

Changing configuration triggers recalculation. Changes are made by the process owner and are auditable.

