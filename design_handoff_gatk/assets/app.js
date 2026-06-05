/* ============================================================
   GATK — app shell: nav, router, interactions
   ============================================================ */
const NAV = [
  { items: [ { id:'dashboard', label:'Dashboard', icon:'dashboard' } ] },
  { label:'Inventori', items: [
    { id:'data-barang', label:'Data Barang', icon:'box' },
    { id:'log-stok',    label:'Log Stok',    icon:'history' },
    { id:'restock',     label:'Restock Barang', icon:'truck' },
  ]},
  { label:'Permintaan', items: [
    { id:'permintaan', label:'Daftar Permintaan', icon:'clipboard', badge:2 },
    { id:'monitoring', label:'Monitoring Tugas', icon:'monitor' },
  ]},
  { label:'Laporan', items: [
    { id:'pengeluaran', label:'Pengeluaran', icon:'trendDown' },
    { id:'posisi',      label:'Posisi Stok', icon:'database' },
    { id:'mutasi',      label:'Mutasi Stok', icon:'shuffle' },
  ]},
  { label:'Kelola', items: [
    { id:'users',  label:'Manajemen User', icon:'users' },
  ]},
];
const TITLES = {
  dashboard:'Dashboard', 'data-barang':'Data Barang', 'log-stok':'Log Stok', restock:'Restock Barang',
  permintaan:'Daftar Permintaan', monitoring:'Monitoring Tugas', pengeluaran:'Laporan Pengeluaran',
  posisi:'Laporan Posisi Stok', mutasi:'Laporan Mutasi Stok', users:'Manajemen User', profil:'Profil Saya',
};

function buildSidebar() {
  const u = DB.user;
  const groups = NAV.map(g => `
    <div class="nav-group">
      ${g.label ? `<div class="nav-label">${g.label}</div>` : ''}
      ${g.items.map(it => `
        <a class="nav-item" data-nav="${it.id}" title="${it.label}">
          ${icon(it.icon)}<span>${it.label}</span>
          ${it.badge ? `<span class="nav-badge">${it.badge}</span>` : ''}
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

function buildTopbar() {
  const u = DB.user;
  document.getElementById('topbar').innerHTML = `
    <div class="topbar-spacer"></div>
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

function navigate(id) {
  if (!PAGES[id]) id = 'dashboard';
  document.querySelectorAll('.nav-item[data-nav]').forEach(n =>
    n.classList.toggle('active', n.dataset.nav === id));
  document.getElementById('view').innerHTML = '<div class="page">' + PAGES[id]() + '</div>';
  const shell = document.querySelector('.shell');
  const dd = document.getElementById('profileDropdown');
  if (dd) dd.classList.remove('open');
  if (window.innerWidth <= 860) shell.classList.remove('nav-open');
  document.querySelector('.main').scrollTop = 0;
  window.scrollTo(0,0);
  history.replaceState(null,'',('#'+id));
}

/* ---------------- Modals ---------------- */
function openModal(html) {
  const back = document.getElementById('modal');
  back.innerHTML = `<div class="modal">${html}</div>`;
  requestAnimationFrame(()=>back.classList.add('open'));
}
function closeModal(){ document.getElementById('modal').classList.remove('open'); }

function requestModal(kode) {
  const r = DB.requests.find(x=>x.kode===kode); if(!r) return;
  const itemRows = r.items.map(it=>`<tr>
    <td><span class="code-pill">${it.kode}</span></td>
    <td class="cell-title">${it.nama}</td>
    <td class="t-right t-num t-strong">${it.qty}</td>
    <td class="t-muted">${it.satuan}</td></tr>`).join('');
  const actions = r.status==='Menunggu'
    ? `<button class="btn btn-outline" onclick="closeModal()">Tolak</button>
       <button class="btn btn-primary" onclick="approveReq('${r.kode}')">${icon('checkPlain')} Setujui Permintaan</button>`
    : `<button class="btn btn-dark" onclick="closeModal()">Tutup</button>`;
  openModal(`
    <div class="modal-head">
      <div><h3>${r.kode}</h3><p>Detail permintaan ATK</p></div>
      <button class="modal-x" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 20px;margin-bottom:18px">
        <div><div class="t-muted" style="font-size:12px">Peminta</div><div style="font-weight:600">${r.peminta}</div></div>
        <div><div class="t-muted" style="font-size:12px">Divisi / Lokasi</div><div style="font-weight:600">${r.divisi} · ${r.lokasi}</div></div>
        <div><div class="t-muted" style="font-size:12px">Tanggal</div><div style="font-weight:600 " class="mono">${r.dibuat}</div></div>
        <div><div class="t-muted" style="font-size:12px">Status</div><div>${statusBadge(r.status)}</div></div>
      </div>
      <div class="card" style="box-shadow:none">
        <table class="tbl"><thead><tr><th>Kode</th><th>Barang</th><th class="t-right">Jumlah</th><th>Satuan</th></tr></thead>
        <tbody>${itemRows}</tbody></table>
      </div>
    </div>
    <div class="modal-foot">${actions}</div>`);
}
function approveReq(kode){
  const r = DB.requests.find(x=>x.kode===kode); if(r) r.status='Disetujui';
  closeModal(); navigate(currentId());
}
function userModal(email){
  const u = DB.users.find(x=>x.email===email); if(!u) return;
  openModal(`
    <div class="modal-head">
      <div style="display:flex;align-items:center;gap:13px">
        <span class="avatar" style="width:48px;height:48px;border-radius:12px;font-size:16px">${u.initials}</span>
        <div><h3>${u.nama}</h3><p class="mono">${u.email}</p></div>
      </div>
      <button class="modal-x" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <dl class="dl">
        <div class="dl-row"><dt>Divisi</dt><dd>${u.divisi}</dd></div>
        <div class="dl-row"><dt>Role</dt><dd><span class="badge badge-info b-plain">${u.role}</span></dd></div>
        <div class="dl-row"><dt>Status</dt><dd>${statusBadge(u.status==='Menunggu'?'Menunggu':u.status)}</dd></div>
      </dl>
    </div>
    <div class="modal-foot">
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button class="btn btn-primary" onclick="closeModal()">${icon('edit')} Edit User</button>
    </div>`);
}
function infoModal(title, msg){
  openModal(`<div class="modal-head"><div><h3>${title}</h3></div><button class="modal-x" onclick="closeModal()">✕</button></div>
    <div class="modal-body"><p class="t-muted" style="margin:0">${msg}</p></div>
    <div class="modal-foot"><button class="btn btn-primary" onclick="closeModal()">Mengerti</button></div>`);
}

function itemFormModal(){
  const nextNum = DB.items.reduce((m,it)=>{
    const n = parseInt((it.kode.match(/\d+/)||[0])[0],10); return Math.max(m,n);
  }, 0) + 1;
  const kode = 'ATK-' + String(nextNum).padStart(3,'0');
  openModal(`
    <div class="modal-head">
      <div><h3>Tambah Barang</h3><p>Tambahkan barang ATK baru ke master data</p></div>
      <button class="modal-x" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div class="field"><label>Kode Barang</label>
          <input class="input mono" id="it-kode" value="${kode}"></div>
        <div class="field"><label>Kategori</label>
          <select class="select" id="it-kategori">
            <option>Alat Tulis</option><option>Kertas</option><option>Perkakas</option><option>Lainnya</option>
          </select></div>
        <div class="field" style="grid-column:1/-1"><label>Nama Barang</label>
          <input class="input" id="it-nama" placeholder="mis. Map Plastik Folio"></div>
        <div class="field"><label>Satuan</label>
          <select class="select" id="it-satuan">
            <option>pcs</option><option>rim</option><option>box</option><option>pack</option><option>lusin</option>
          </select></div>
        <div class="field"><label>Stok Awal</label>
          <input class="input" id="it-stok" type="number" min="0" value="0"></div>
        <div class="field" style="grid-column:1/-1"><label>Stok Minimum</label>
          <input class="input" id="it-min" type="number" min="0" value="5">
          <span class="hint">Sistem menandai "Menipis" jika stok ≤ nilai ini.</span></div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button class="btn btn-primary" onclick="saveItem()">${icon('checkPlain')} Simpan Barang</button>
    </div>`);
  setTimeout(()=>{ const n=document.getElementById('it-nama'); if(n) n.focus(); }, 60);
}
function saveItem(){
  const g = id => document.getElementById(id);
  const nama = g('it-nama').value.trim();
  if (!nama){ g('it-nama').style.borderColor = 'var(--danger)'; g('it-nama').focus(); return; }
  DB.items.push({
    kode: g('it-kode').value.trim() || ('ATK-' + (DB.items.length+1)),
    nama,
    kategori: g('it-kategori').value,
    satuan: g('it-satuan').value,
    stok: parseInt(g('it-stok').value,10) || 0,
    min: parseInt(g('it-min').value,10) || 0,
    masuk: 0, keluar: 0,
  });
  closeModal();
  navigate('data-barang');
}

function currentId(){ return (location.hash||'#dashboard').slice(1); }

/* ---------------- Responsive ---------------- */
function syncMobile(){
  const shell = document.querySelector('.shell');
  const mobile = window.innerWidth <= 860;
  shell.classList.toggle('is-mobile', mobile);
  if (mobile){
    shell.classList.remove('nav-collapsed');
  } else {
    shell.classList.remove('nav-open');
    shell.classList.toggle('nav-collapsed', localStorage.getItem('gatk-nav') === 'collapsed');
  }
}

/* ---------------- Boot + delegation ---------------- */
function boot(){
  buildSidebar(); buildTopbar();
  const shell = document.querySelector('.shell');
  syncMobile();
  window.addEventListener('resize', syncMobile);
  navigate(currentId());

  document.addEventListener('click', e => {
    const brand = e.target.closest('#brandToggle');
    if (brand){
      if (shell.classList.contains('is-mobile')){
        shell.classList.toggle('nav-open');
      } else {
        shell.classList.toggle('nav-collapsed');
        localStorage.setItem('gatk-nav', shell.classList.contains('nav-collapsed') ? 'collapsed' : 'open');
      }
      return;
    }
    if (e.target.id === 'navBackdrop'){ shell.classList.remove('nav-open'); return; }

    const pbtn = e.target.closest('#profileBtn');
    const dd = document.getElementById('profileDropdown');
    if (pbtn){ dd.classList.toggle('open'); return; }
    if (dd && dd.classList.contains('open') && !e.target.closest('#profileDropdown')) dd.classList.remove('open');
    const nav = e.target.closest('[data-nav]');
    if (nav){ e.preventDefault(); navigate(nav.dataset.nav); return; }

    const req = e.target.closest('[data-req]');
    if (req){ requestModal(req.dataset.req); return; }

    const usr = e.target.closest('[data-user]');
    if (usr){ userModal(usr.dataset.user); return; }

    const eye = e.target.closest('[data-eye]');
    if (eye){
      const inp = eye.parentElement.querySelector('input');
      const show = inp.type==='password';
      inp.type = show?'text':'password';
      eye.innerHTML = icon(show?'eyeOff':'eye');
      return;
    }
    const uact = e.target.closest('[data-uact]');
    if (uact){
      const u = DB.users.find(x=>x.email===uact.dataset.uemail);
      if (u){
        const a = uact.dataset.uact;
        u.status = a==='verifikasi' ? 'Aktif' : a==='tolak' ? 'Ditolak' : a==='nonaktif' ? 'Nonaktif' : 'Aktif';
      }
      navigate('users');
      return;
    }
    const act = e.target.closest('[data-action]');
    if (act){
      if (act.dataset.action==='add-item') itemFormModal();
      return;
    }
    const item = e.target.closest('[data-item]');
    if (item){ infoModal('Edit Barang', 'Edit data untuk <b>'+item.dataset.item+'</b>.'); return; }

    if (e.target.id==='modal') closeModal();
  });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeModal(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
