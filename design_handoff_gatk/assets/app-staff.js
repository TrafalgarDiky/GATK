/* ============================================================
   GATK Staff — shell, router, keranjang
   ============================================================ */
const STAFF = { name: 'Staff Demo', email: 'staff@gatk.dev', role: 'Staff', divisi: 'HR', initials: 'SD' };

const NAV_S = [
  { items: [ { id:'dashboard', label:'Dashboard', icon:'dashboard' } ] },
  { label:'Inventori', items: [ { id:'katalog', label:'Katalog ATK', icon:'box' } ] },
  { label:'Permintaan', items: [
    { id:'permintaan', label:'Permintaan', icon:'cart' },
    { id:'riwayat',    label:'Riwayat Permintaan', icon:'history' },
  ]},
];
const TITLES_S = { dashboard:'Dashboard', katalog:'Katalog ATK', permintaan:'Permintaan', riwayat:'Riwayat Permintaan', profil:'Profil Saya' };

let CART = [];
let DETAIL_KODE = null, DETAIL_STOK = 0;

/* ---------------- Build chrome ---------------- */
function buildSidebarS(){
  const groups = NAV_S.map(g => `
    <div class="nav-group">
      ${g.label ? `<div class="nav-label">${g.label}</div>` : ''}
      ${g.items.map(it => `
        <a class="nav-item" data-nav="${it.id}" title="${it.label}">
          ${icon(it.icon)}<span>${it.label}</span>
          ${it.id==='permintaan' ? `<span class="nav-badge" id="navCartBadge" style="display:none">0</span>` : ''}
        </a>`).join('')}
    </div>`).join('');
  document.getElementById('sidebar').innerHTML = `
    <div class="brand" id="brandToggle" title="Klik logo untuk melipat / membuka menu">
      <div class="brand-mark">G</div>
      <div class="brand-text"><div class="brand-name">GATK</div><div class="brand-sub">Gudang ATK</div></div>
    </div>
    <nav class="nav">${groups}</nav>
    <div class="nav-foot"><a class="nav-item" href="GATK Login.html" title="Keluar">${icon('logout')}<span>Keluar</span></a></div>`;
}
function buildTopbarS(){
  const u = STAFF;
  document.getElementById('topbar').innerHTML = `
    <div class="topbar-spacer"></div>
    <button class="icon-btn" id="topCartBtn" title="Permintaan" style="position:relative">${icon('cart')}
      <span class="cart-fab-badge" id="topCartBadge" style="display:none">0</span></button>
    <button class="icon-btn" title="Notifikasi">${icon('bell')}</button>
    <div class="profile-menu">
      <button class="icon-btn" id="profileBtn" title="Akun">${icon('user')}</button>
      <div class="dropdown" id="profileDropdown">
        <div class="dd-head">
          <span class="avatar">${u.initials}</span>
          <div class="dd-who"><b>${u.name}</b><span>${u.email}</span></div>
        </div>
        <div class="dd-sep"></div>
        <button class="dd-item" data-nav="profil">${icon('user')}<span>Info Akun</span></button>
        <div class="dd-sep"></div>
        <a class="dd-item dd-danger" href="GATK Login.html">${icon('logout')}<span>Logout</span></a>
      </div>
    </div>`;
}

function navigateS(id){
  if (!PAGES_S[id]) id = 'dashboard';
  document.querySelectorAll('.nav-item[data-nav]').forEach(n => n.classList.toggle('active', n.dataset.nav === id));
  document.getElementById('view').innerHTML = '<div class="page">' + PAGES_S[id]() + '</div>';
  const shell = document.querySelector('.shell');
  const dd = document.getElementById('profileDropdown'); if (dd) dd.classList.remove('open');
  if (window.innerWidth <= 860) shell.classList.remove('nav-open');
  window.scrollTo(0,0);
  history.replaceState(null,'','#'+id);
}
function currentIdS(){ return (location.hash||'#dashboard').slice(1); }

/* ---------------- Modal ---------------- */
function openModal(html){
  const back = document.getElementById('modal');
  back.innerHTML = `<div class="modal">${html}</div>`;
  requestAnimationFrame(()=>back.classList.add('open'));
}
function closeModal(){ document.getElementById('modal').classList.remove('open'); }

/* ---------------- Detail barang ---------------- */
function openItemDetail(kode){
  const it = DB.items.find(x=>x.kode===kode); if(!it || it.stok<=0) return;
  DETAIL_KODE = kode; DETAIL_STOK = it.stok;
  const inCart = CART.find(c=>c.kode===kode);
  const startQty = inCart ? inCart.qty : 1;
  const low = it.stok <= it.min;
  openModal(`
    <div class="modal-head">
      <div><h3>${it.nama}</h3><p class="mono">${it.kode} · ${it.kategori}</p></div>
      <button class="modal-x" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div class="cat-img" style="height:152px;border-radius:12px;border:1px solid var(--line-2);margin-bottom:16px">
        ${icon('image')}<span class="lbl">${it.kode}</span>
      </div>
      <div style="display:flex;gap:9px;margin-bottom:14px">
        <span class="badge badge-slate b-plain">Stok ${it.stok} ${it.satuan}</span>
        ${low ? '<span class="badge badge-warn">Menipis</span>' : '<span class="badge badge-ok">Tersedia</span>'}
      </div>
      <div class="t-muted" style="font-size:13.5px;line-height:1.6;margin-bottom:18px">${it.desc||''}</div>
      <div class="field"><label>Jumlah Diminta</label>
        <div class="stepper" style="margin-top:2px">
          <button onclick="detailStep(-1)">−</button>
          <input id="detailQtyInput" value="${startQty}" readonly>
          <button onclick="detailStep(1)">+</button>
        </div>
        <span class="hint">Maksimal ${it.stok} ${it.satuan}</span>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-outline" onclick="closeModal()">Batalkan</button>
      <button class="btn btn-primary" onclick="addFromDetail()">${icon('cart')} Masukkan Keranjang</button>
    </div>`);
}
function detailStep(d){
  const inp = document.getElementById('detailQtyInput'); if(!inp) return;
  let v = (parseInt(inp.value,10)||1) + d;
  inp.value = Math.max(1, Math.min(DETAIL_STOK, v));
}
function addFromDetail(){
  const inp = document.getElementById('detailQtyInput');
  const qty = Math.max(1, parseInt(inp.value,10)||1);
  addToCart(DETAIL_KODE, qty, true);
  closeModal();
  toast(`${qty} barang ditambahkan ke permintaan`);
}

/* ---------------- Keranjang ---------------- */
function addToCart(kode, qty, replace){
  const it = DB.items.find(x=>x.kode===kode); if(!it || it.stok<=0) return;
  qty = Math.max(1, Math.min(it.stok, qty||1));
  const ex = CART.find(c=>c.kode===kode);
  if (ex) ex.qty = replace ? qty : Math.min(it.stok, ex.qty + qty);
  else CART.push({ kode:it.kode, nama:it.nama, satuan:it.satuan, stok:it.stok, qty });
  syncCartUI();
  if (currentIdS()==='permintaan') navigateS('permintaan');
}
function setQty(kode, delta){
  const c = CART.find(x=>x.kode===kode); if(!c) return;
  c.qty += delta;
  if (c.qty <= 0) CART = CART.filter(x=>x.kode!==kode);
  else c.qty = Math.min(c.stok, c.qty);
  syncCartUI();
  if (currentIdS()==='permintaan') navigateS('permintaan');
}
function removeFromCart(kode){
  CART = CART.filter(x=>x.kode!==kode);
  syncCartUI();
  if (currentIdS()==='permintaan') navigateS('permintaan');
}
function syncCartUI(){
  const n = CART.length;
  const tb = document.getElementById('topCartBadge');
  if (tb){ tb.textContent = n; tb.style.display = n?'grid':'none'; }
  const nb = document.getElementById('navCartBadge');
  if (nb){ nb.textContent = n; nb.style.display = n?'grid':'none'; }
}
function submitCart(){
  if (!CART.length) return;
  const nextNum = DB.requests.reduce((m,r)=>{ const n=parseInt((r.kode.match(/(\d+)$/)||[0])[0],10); return Math.max(m,n); },0)+1;
  const kode = 'PR-2026-' + String(nextNum).padStart(3,'0');
  DB.requests.unshift({
    kode, peminta: STAFF.name, divisi: STAFF.divisi, lokasi: 'Lt. 3 — HR',
    tanggal: '31/5/2026', dibuat: '31/5/2026, 14.20', diperbarui: '31/5/2026, 14.20',
    status: 'Menunggu', items: CART.map(c=>({ nama:c.nama, kode:c.kode, qty:c.qty, satuan:c.satuan })),
  });
  CART = []; syncCartUI(); navigateS('riwayat');
  openModal(`<div class="modal-head"><div><h3>Permintaan Terkirim</h3><p>${kode} berhasil diajukan</p></div>
    <button class="modal-x" onclick="closeModal()">✕</button></div>
    <div class="modal-body"><div style="display:flex;gap:12px;align-items:center">
      <span class="kpi-ico tint-green" style="width:42px;height:42px">${icon('check')}</span>
      <div class="t-muted" style="font-size:13.5px">Permintaan Anda menunggu review admin. Pantau statusnya di Riwayat Permintaan.</div></div></div>
    <div class="modal-foot"><button class="btn btn-primary" onclick="closeModal()">Selesai</button></div>`);
}

/* ---------------- Detail riwayat + batalkan ---------------- */
function requestDetailS(kode){
  const r = DB.requests.find(x=>x.kode===kode); if(!r) return;
  const itemRows = r.items.map(it=>`<tr>
    <td><span class="code-pill">${it.kode}</span></td>
    <td class="cell-title">${it.nama}</td>
    <td class="t-right t-num t-strong">${it.qty}</td>
    <td class="t-muted">${it.satuan}</td></tr>`).join('');
  openModal(`
    <div class="modal-head">
      <div><h3 class="mono">${r.kode}</h3><p>Detail permintaan Anda</p></div>
      <button class="modal-x" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 20px;margin-bottom:18px">
        <div><div class="t-muted" style="font-size:12px">Tanggal Diajukan</div><div style="font-weight:600" class="mono">${r.dibuat}</div></div>
        <div><div class="t-muted" style="font-size:12px">Status</div><div>${statusBadge(r.status)}</div></div>
      </div>
      <div class="card" style="box-shadow:none">
        <table class="tbl"><thead><tr><th>Kode</th><th>Barang</th><th class="t-right">Jumlah</th><th>Satuan</th></tr></thead>
        <tbody>${itemRows}</tbody></table>
      </div>
    </div>
    <div class="modal-foot">
      ${r.status==='Menunggu'?`<button class="btn btn-danger-o" onclick="cancelReq('${r.kode}')">Batalkan Permintaan</button>`:''}
      <button class="btn btn-dark" onclick="closeModal()">Tutup</button>
    </div>`);
}
function cancelReq(kode){
  const r = DB.requests.find(x=>x.kode===kode); if(r) r.status = 'Dibatalkan';
  closeModal(); navigateS('riwayat');
}

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(msg){
  let t = document.getElementById('toast');
  if (!t){ t = document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); }
  t.innerHTML = icon('checkPlain') + '<span>'+msg+'</span>';
  requestAnimationFrame(()=>t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------------- Responsive + boot ---------------- */
function syncMobile(){
  const shell = document.querySelector('.shell');
  const mobile = window.innerWidth <= 860;
  shell.classList.toggle('is-mobile', mobile);
  if (mobile) shell.classList.remove('nav-collapsed');
  else { shell.classList.remove('nav-open'); shell.classList.toggle('nav-collapsed', localStorage.getItem('gatk-nav')==='collapsed'); }
}

function bootS(){
  buildSidebarS(); buildTopbarS();
  const shell = document.querySelector('.shell');
  syncMobile(); window.addEventListener('resize', syncMobile);
  syncCartUI();
  navigateS(currentIdS());

  document.addEventListener('click', e => {
    const brand = e.target.closest('#brandToggle');
    if (brand){
      if (shell.classList.contains('is-mobile')) shell.classList.toggle('nav-open');
      else { shell.classList.toggle('nav-collapsed'); localStorage.setItem('gatk-nav', shell.classList.contains('nav-collapsed')?'collapsed':'open'); }
      return;
    }
    if (e.target.id === 'navBackdrop'){ shell.classList.remove('nav-open'); return; }

    const pbtn = e.target.closest('#profileBtn');
    const dd = document.getElementById('profileDropdown');
    if (pbtn){ dd.classList.toggle('open'); return; }
    if (dd && dd.classList.contains('open') && !e.target.closest('#profileDropdown')) dd.classList.remove('open');

    if (e.target.closest('#topCartBtn')){ navigateS('permintaan'); return; }

    const nav = e.target.closest('[data-nav]');
    if (nav){ e.preventDefault(); navigateS(nav.dataset.nav); return; }

    const det = e.target.closest('[data-detail]');
    if (det){ openItemDetail(det.dataset.detail); return; }

    const qty = e.target.closest('[data-qty]');
    if (qty){ const [k,d] = qty.dataset.qty.split('|'); setQty(k, parseInt(d,10)); return; }
    const rm = e.target.closest('[data-cartrm]');
    if (rm){ removeFromCart(rm.dataset.cartrm); return; }
    if (e.target.closest('#cartSubmit')){ submitCart(); return; }

    const req = e.target.closest('[data-req]');
    if (req){ requestDetailS(req.dataset.req); return; }
    const cancel = e.target.closest('[data-cancel]');
    if (cancel){ cancelReq(cancel.dataset.cancel); return; }

    if (e.target.id === 'modal') closeModal();
  });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeModal(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootS);
else bootS();
