/* ============================================================
   GATK — shared UI helpers
   ============================================================ */

function pageHead(title, sub, actions) {
  return `<div class="page-head">
    <div class="ph-text">
      <h1 class="page-title">${title}</h1>
      ${sub ? `<p class="page-sub">${sub}</p>` : ''}
    </div>
    ${actions ? `<div class="ph-actions">${actions}</div>` : ''}
  </div>`;
}

function kpi(label, value, tint, ico, foot) {
  return `<div class="kpi">
    <div class="kpi-top">
      <span class="kpi-label">${label}</span>
      <span class="kpi-ico ${tint}">${icon(ico)}</span>
    </div>
    <div class="kpi-val">${value}</div>
    ${foot ? `<div class="kpi-foot">${foot}</div>` : ''}
  </div>`;
}

function toolbar(placeholder, selects, extra) {
  const sel = (selects || []).map(s =>
    `<select class="select">${s.map(o => `<option>${o}</option>`).join('')}</select>`
  ).join('');
  return `<div class="toolbar">
    <div class="search">${icon('search')}<input class="input" placeholder="${placeholder}"></div>
    ${sel}
    ${extra || ''}
  </div>`;
}

function emptyState(title, msg, ico) {
  return `<div class="empty">
    <div class="empty-ico">${icon(ico || 'inbox')}</div>
    <h4>${title}</h4>
    <p>${msg}</p>
  </div>`;
}

/* build a table: cols = [{h, cls}], rows = array of html-cell arrays */
function table(cols, rows) {
  const head = cols.map(c => `<th class="${c.cls||''}">${c.h}</th>`).join('');
  const body = rows.length
    ? rows.map(r => `<tr>${r.map((c,i) => `<td class="${cols[i].cls||''}">${c}</td>`).join('')}</tr>`).join('')
    : '';
  return `<div class="table-wrap"><table class="tbl">
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

function stockStatus(it) {
  if (it.stok <= 0) return 'Habis';
  if (it.stok <= it.min) return 'Menipis';
  return 'Normal';
}
