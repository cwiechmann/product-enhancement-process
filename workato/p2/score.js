// FUNC | Calculate score: a PURE function (no Jira, no Salesforce, no tables). Implements spec section 5.
// Inputs (JSON): config (key -> value, passed in as a snapshot), effort_size, strategic_multiplier, as_of, opp_gaps[].
// Fails closed: a missing or non-numeric config value that the calculation needs gives success=false and names the key(s).
const SEV = { BLOCKER: 'severity_weight_blocker', MAJOR: 'severity_weight_major', COMPETITIVE_DISADVANTAGE: 'severity_weight_competitive', NICE_TO_HAVE: 'severity_weight_nice' };
const COUNTING = ['Open', 'Won', 'Lost'];
exports.main = ({args_json}) => {
  const fail = (m, extra) => Object.assign({ success: false, error: m, result_json: '' }, extra || {});
  let a = {};
  try { a = JSON.parse(args_json || '{}'); } catch (e) { return fail('args_json is not valid JSON'); }
  const cfg = a.config || {};
  const gaps = Array.isArray(a.opp_gaps) ? a.opp_gaps : [];
  const missing = new Set();
  const num = (k) => { const v = cfg[k]; if (v === undefined || v === null || String(v).trim() === '') return null; const n = Number(v); return isNaN(n) ? null : n; };
  const need = (k) => { const v = num(k); if (v === null) missing.add(k); return v; };
  const asOf = a.as_of ? new Date(a.as_of) : new Date();
  const notes = [];
  const rows = gaps.map(g => ({ g: g, key: String(g.key || ''), counted: 0, note: '', carrier_key: '', eligible: false, base: 0, sev: 0, stage: 0, flag: 1 }));
  let windowCutoff = null;
  const inWindow = (g) => {
    if (windowCutoff === null) { const m = need('lost_deal_window_months'); if (m === null) return false; windowCutoff = new Date(asOf.getTime()); windowCutoff.setUTCMonth(windowCutoff.getUTCMonth() - m); }
    const d = g.closed_at ? new Date(g.closed_at) : null;
    return !!d && !isNaN(d.getTime()) && d >= windowCutoff;
  };
  for (const r of rows) {
    const g = r.g, t = g.gap_type, st = g.status;
    if (!COUNTING.includes(st)) { r.note = 'status ' + st + ' does not count'; continue; }
    const arr = (g.arr_basis === null || g.arr_basis === undefined || g.arr_basis === '') ? NaN : Number(g.arr_basis);
    if (t === 'NEW_LOGO' || t === 'EXPANSION') {
      if (isNaN(arr)) { r.note = 'arr_basis missing: not counted'; continue; }
      if (arr < 0) { r.note = 'negative ARR on a ' + t + ' Opp-Gap: not counted'; continue; }
      const sk = SEV[g.severity]; if (!sk) { r.note = 'severity missing or unknown: not counted'; continue; }
      r.sev = need(sk);
      if (st === 'Open') { const p = Number(g.stage_probability); if (g.stage_probability === null || g.stage_probability === undefined || isNaN(p) || p < 0 || p > 1) { r.note = 'stage_probability missing or not 0 to 1: not counted'; continue; } r.stage = p; }
      else if (st === 'Won') r.stage = need('won_factor');
      else { if (!g.closed_at) { r.note = 'Lost without a close date: not counted'; continue; } r.stage = need(t === 'NEW_LOGO' ? 'stage_factor_lost_new_logo' : 'stage_factor_lost_expansion'); if (!inWindow(g)) { r.note = 'lost outside the ' + String(cfg.lost_deal_window_months) + ' month window: not counted'; continue; } }
      r.base = arr;
    } else if (t === 'CHURN_RISK') {
      if (g.is_churn_opportunity !== true) { r.note = g.is_churn_opportunity === false ? 'the opportunity is not of Type Renewal with Churn: not counted' : 'opportunity Type not known: not counted'; continue; }
      if (isNaN(arr) || !(arr < 0)) { r.note = 'a churn opportunity must have negative ARR: not counted'; continue; }
      const sk = SEV[g.severity]; if (!sk) { r.note = 'severity missing or unknown: not counted'; continue; }
      if (!g.churn_opportunity_id) { r.note = 'churn opportunity id missing: not counted'; continue; }
      r.sev = need(sk); r.stage = 1;
      if (st === 'Lost') { if (!g.closed_at) { r.note = 'Lost without a close date: not counted'; continue; } if (!inWindow(g)) { r.note = 'lost outside the ' + String(cfg.lost_deal_window_months) + ' month window: not counted'; continue; } }
      r.base = Math.abs(arr);
    } else if (t === 'LOST_DEAL') {
      if (isNaN(arr)) { r.note = 'arr_basis missing: not counted'; continue; }
      if (arr < 0) { r.note = 'negative ARR on a LOST_DEAL Opp-Gap: not counted'; continue; }
      if (!g.closed_at) { r.note = 'LOST_DEAL without a close date: not counted'; continue; }
      if (!inWindow(g)) { r.note = 'lost outside the ' + String(cfg.lost_deal_window_months) + ' month window: not counted'; continue; }
      r.sev = 1.0; r.stage = 1.0; r.base = arr;
    } else { r.note = 'unknown gap_type ' + t + ': not counted'; continue; }
    r.flag = g.flagship ? need('flagship_factor') : 1;
    r.eligible = true;
  }
  // churn-risk de-duplication per churn opportunity: highest severity weight, then earliest creation, then key
  const groups = {};
  rows.filter(r => r.eligible && r.g.gap_type === 'CHURN_RISK').forEach(r => { (groups[r.g.churn_opportunity_id] = groups[r.g.churn_opportunity_id] || []).push(r); });
  const carriers = {};
  Object.keys(groups).forEach(id => {
    const l = groups[id].slice().sort((x, y) => (y.sev - x.sev) || String(x.g.created_at || '').localeCompare(String(y.g.created_at || '')) || x.key.localeCompare(y.key));
    carriers[id] = l[0].key;
    l.slice(1).forEach(r => { r.eligible = false; r.carrier_key = l[0].key; r.note = 'same churn opportunity ' + id + ' is counted once, by ' + l[0].key; });
  });
  const mult = (a.strategic_multiplier === undefined || a.strategic_multiplier === null || String(a.strategic_multiplier).trim() === '') ? 1.0 : Number(a.strategic_multiplier);
  if (isNaN(mult)) missing.add('strategic_multiplier');
  let effortValue = null;
  if (a.effort_size) { effortValue = need('effort_value_' + a.effort_size); if (effortValue !== null && !(effortValue > 0)) { missing.add('effort_value_' + a.effort_size); } }
  if (missing.size) return fail('missing or invalid configuration value(s): ' + Array.from(missing).join(', '), { missing_keys: Array.from(missing) });
  const split = { pipeline: 0, installed_base: 0, lost: 0 };
  let wr = 0, attached = 0;
  for (const r of rows) {
    if (COUNTING.includes(r.g.status)) attached++;
    if (!r.eligible) continue;
    r.counted = r.base * r.sev * r.stage * r.flag;
    wr += r.counted;
    if (r.g.status === 'Lost' || r.g.gap_type === 'LOST_DEAL') split.lost += r.counted;
    else if (r.g.status === 'Open' && (r.g.gap_type === 'NEW_LOGO' || r.g.gap_type === 'EXPANSION')) split.pipeline += r.counted;
    else split.installed_base += r.counted;
  }
  // log note for the Ambassador when one account has a counted churn-risk Opp-Gap and a counted NEW_LOGO or EXPANSION Opp-Gap
  const byAcc = {};
  rows.filter(r => r.eligible).forEach(r => { const k = r.g.account_id || ''; if (!k) return; (byAcc[k] = byAcc[k] || []).push(r); });
  Object.keys(byAcc).forEach(k => { const c = byAcc[k].filter(r => r.g.gap_type === 'CHURN_RISK'), n = byAcc[k].filter(r => r.g.gap_type === 'NEW_LOGO' || r.g.gap_type === 'EXPANSION'); if (c.length && n.length) notes.push('account ' + k + ' has churn-risk (' + c.map(r => r.key).join(', ') + ') and new-logo or expansion (' + n.map(r => r.key).join(', ') + ') Opp-Gaps on this Product Gap: both counted, the Ambassador may want to look'); });
  let score = null;
  if (!a.effort_size) notes.push('effort_size not set: score not calculated'); else score = wr * mult / effortValue;
  const out = { weighted_revenue: wr, split: split, score: score, effort_value: effortValue, strategic_multiplier: mult, attached_count: attached,
    per_opp_gap: rows.map(r => ({ key: r.key, counted_amount: r.counted, note: r.note, carrier_key: r.carrier_key })), churn_carriers: carriers, notes: notes };
  return { success: true, error: '', result_json: JSON.stringify(out) };
};
