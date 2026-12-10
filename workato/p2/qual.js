// FUNC | Evaluate qualification: a PURE function. Implements spec section 7 with the design decisions: no flagship exception (b2),
// security/compliance counts only when an Ambassador confirmed it (a12). Never demotes. Exceptions do not change the score.
const SIZES = ['S', 'M', 'L', 'XL'];
exports.main = ({args_json}) => {
  const fail = (m, extra) => Object.assign({ success: false, error: m, result_json: '' }, extra || {});
  let a = {};
  try { a = JSON.parse(args_json || '{}'); } catch (e) { return fail('args_json is not valid JSON'); }
  const cfg = a.config || {};
  const missing = new Set();
  const num = (k) => { const v = cfg[k]; if (v === undefined || v === null || String(v).trim() === '') return null; const n = Number(v); return isNaN(n) ? null : n; };
  const need = (k) => { const v = num(k); if (v === null) missing.add(k); return v; };
  const wr = Number(a.weighted_revenue);
  if (a.weighted_revenue === undefined || a.weighted_revenue === null || isNaN(wr)) return fail('weighted_revenue required');
  const T = need('revenue_threshold_T');
  const gaps = (Array.isArray(a.opp_gaps) ? a.opp_gaps : []).filter(g => ['Open', 'Won', 'Lost'].includes(g.status));
  const limit = gaps.length ? need('large_deal_limit') : null;
  const effort = a.effort_size ? String(a.effort_size) : '';
  let qmax = null, qbar = null;
  if (effort) { const m = cfg.quick_win_max_size; if (m === undefined || m === null || String(m).trim() === '' || !SIZES.includes(String(m))) missing.add('quick_win_max_size'); else qmax = String(m); qbar = need('quick_win_bar'); if (!SIZES.includes(effort)) return fail('effort_size must be S, M, L or XL'); }
  if (missing.size) return fail('missing or invalid configuration value(s): ' + Array.from(missing).join(', '), { missing_keys: Array.from(missing) });
  const paths = [];
  if (wr >= T) paths.push('THRESHOLD');
  if (a.strategic_theme && String(a.strategic_theme).trim() !== '') paths.push('STRATEGIC_THEME');
  if (gaps.some(g => Number(g.arr_basis) > limit)) paths.push('LARGE_DEAL');
  if (a.security_compliance_confirmed === true) paths.push('SECURITY_COMPLIANCE');
  if (effort && SIZES.indexOf(effort) <= SIZES.indexOf(qmax) && wr >= qbar) paths.push('QUICK_WIN');
  const already = a.already_qualified === true;
  const out = { qualified: already || paths.length > 0, paths: paths, qualification_path: already && a.existing_path ? String(a.existing_path) : (paths[0] || ''), newly_qualified: !already && paths.length > 0, demoted: false,
    note: already ? 'already qualified: never demoted' : '' };
  return { success: true, error: '', result_json: JSON.stringify(out) };
};
