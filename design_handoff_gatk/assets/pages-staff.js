/* ============================================================
   GATK Staff — page renderers
   ============================================================ */
const PAGES_S = {};

function myRequests(){ return DB.requests.filter(r => r.peminta === STAFF.name); }
function cartUnits(){ return CART.reduce((s,c)=>s+c.qty, 0); }

/* ---------------- DASHBOARD ---------------- */
PAGES_S.dashboard = () => {
  const mine = myRequests();
  const menunggu = mine.filter(r=>r.status==='Menunggu').length;
  const disetujui = mine.filter(r=>r.status==='Disetujui').length;
  const selesai = mine.filter(r=>r.status==='Selesai').length;
  return pageHead('Dashboard', 'Ringkasan aktivitas permintaan ATK Anda')
  + `<div class="kpi-grid mb-20">
      ${kpi('Total Permintaan', mine.length, 'tint-blue', 'clipboard', 'Sepanjang waktu')}
      ${kpi('Menunggu Review', menunggu, 'tint-amber', 'clock', 'Sedang diproses admin')}
      ${kpi('Disetujui', disetujui, 'tint-green', 'check', 'Siap diambil / dikirim')}
      ${kpi('Selesai', selesai, 'tint-slate', 'package', 'Permintaan tuntas')}
    </div>
    <div class="card">
      <div class="card-head">
        <div><h3>Permintaan Terbaru</h3><p>${mine.length} permintaan terakhir</p></div>
        <div class="ch-right"><a class="btn btn-ghost btn-sm" data-nav="riwayat">Lihat semua ${icon('chevR')}</a></div>
      </div>
      <div style="padding:6px 22px 12px">
        ${mine.map(r=>`<div class="act-row" style="cursor:pointer" data-req="${r.kode}">
          <div class="act-main">
            <b class="mono">${r.kode}</b>
            <span>${r.tanggal} · ${r.items.length} item · ${r.items.reduce((s,i)=>s+i.qty,0)} unit</span>
          </div>
          ${statusBadge(r.status)}
        </div>`).join('')}
      </div>
    </div>
    <div class="card card-pad" style="margin-top:16px;display:flex;align-items:center;gap:16px">
      <span class="kpi-ico tint-blue" style="width:42px;height:42px">${icon('box')}</span>
      <div style="flex:1"><b style="font-weight:700">Butuh ATK baru?</b>
        <div class="t-muted" style="font-size:13px">Telusuri katalog dan ajukan permintaan dalam hitungan detik.</div></div>
      <button class="btn btn-primary" data-nav="katalog">${icon('box')} Telusuri Katalog</button>
    </div>`;
};

/* ---------------- KATALOG ATK (card grid) ---------------- */
PAGES_S.katalog = () => {
  const cards = DB.items.map(it=>{
    const low = it.stok <= it.min, habis = it.stok <= 0;
    return `<div class="cat-card" data-detail="${it.kode}">
      <div class="cat-img">
        <span class="cat-cat">${it.kategori}</span>
        ${icon('image')}
        <span class="lbl">${it.kode}</span>
      </div>
      <div class="cat-body">
        <div class="cat-name">${it.nama}</div>
        <div class="cat-meta">
          <span>Stok ${it.stok} ${it.satuan}</span>
          ${habis?'<span class="badge badge-danger" style="margin-left:auto">Habis</span>'
            : low?'<span class="badge badge-warn" style="margin-left:auto">Menipis</span>':''}
        </div>
        <button class="btn btn-primary btn-sm btn-block" data-detail="${it.kode}" ${habis?'disabled':''}>
          ${icon('cart')} ${habis?'Stok Habis':'Minta Barang'}
        </button>
      </div>
    </div>`;
  }).join('');
  return pageHead('Katalog ATK', 'Pilih barang, atur jumlah, lalu masukkan ke permintaan')
    + toolbar('Cari kode atau nama barang…', [['Semua Kategori','Alat Tulis','Kertas','Perkakas']])
    + `<div class="cat-grid">${cards}</div>`;
};

/* ---------------- PERMINTAAN (keranjang sebagai halaman) ---------------- */
PAGES_S.permintaan = () => {
  if (!CART.length){
    return pageHead('Permintaan', 'Barang yang akan Anda ajukan')
      + `<div class="card">${emptyState('Belum ada barang dipilih','Telusuri Katalog ATK dan tekan "Minta Barang" untuk menambahkan ke permintaan.','cart')}
        <div style="text-align:center;padding:0 0 36px"><button class="btn btn-primary" data-nav="katalog">${icon('box')} Buka Katalog ATK</button></div></div>`;
  }
  const items = CART.map(c=>`
    <div class="act-row" style="gap:16px">
      <div class="cat-img" style="width:56px;height:56px;border-radius:10px;border:1px solid var(--line-2);flex-shrink:0;gap:0">${icon('image')}</div>
      <div class="act-main">
        <b style="font-weight:600">${c.nama}</b>
        <span class="mono">${c.kode} · Stok ${c.stok} ${c.satuan}</span>
      </div>
      <div class="stepper">
        <button data-qty="${c.kode}|-1">−</button>
        <input value="${c.qty}" readonly>
        <button data-qty="${c.kode}|1">+</button>
      </div>
      <button class="cart-x" data-cartrm="${c.kode}" title="Hapus">${icon('trash')}</button>
    </div>`).join('');
  return pageHead('Permintaan', `${CART.length} barang dipilih · ${cartUnits()} unit`)
    + `<div class="grid-2" style="grid-template-columns:1.7fr 1fr;align-items:start">
      <div class="card">
        <div class="card-head"><div><h3>Daftar Barang Diminta</h3><p>Atur jumlah atau hapus barang</p></div></div>
        <div style="padding:6px 22px 14px">${items}</div>
      </div>
      <div class="card card-pad req-summary">
        <h3 style="margin:0 0 12px;font-size:15.5px;font-weight:700">Ringkasan</h3>
        <div class="sum-row"><span class="t-muted">Jenis barang</span><span class="v">${CART.length}</span></div>
        <div class="sum-row"><span class="t-muted">Total unit</span><span class="v">${cartUnits()}</span></div>
        <div class="sum-row"><span class="t-muted">Pemohon</span><span class="v" style="font-weight:500">${STAFF.name}</span></div>
        <div class="sum-row total"><span>Permintaan</span><span class="v">${CART.length} item</span></div>
        <button class="btn btn-primary btn-block" id="cartSubmit" style="height:46px;margin-top:14px">${icon('checkPlain')} Ajukan Permintaan</button>
        <button class="btn btn-ghost btn-block" data-nav="katalog" style="margin-top:8px">Tambah barang lagi</button>
      </div>
    </div>`;
};

/* ---------------- RIWAYAT PERMINTAAN ---------------- */
PAGES_S.riwayat = () => {
  const mine = myRequests();
  const rows = mine.map((r,i)=>[
    `<span class="row-no">${String(i+1).padStart(2,'0')}</span>`,
    `<span class="code-pill">${r.kode}</span>`,
    `<span class="t-num t-muted">${r.tanggal}</span>`,
    `<span class="t-num">${r.items.length} item</span>`,
    statusBadge(r.status),
    `<div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn btn-outline btn-sm" data-req="${r.kode}">Detail</button>
        ${r.status==='Menunggu'?`<button class="btn btn-danger-o btn-sm" data-cancel="${r.kode}">Batalkan</button>`:''}
      </div>`,
  ]);
  return pageHead('Riwayat Permintaan', 'Daftar permintaan ATK yang telah Anda ajukan')
    + toolbar('Cari kode permintaan…', [['Semua Status','Menunggu','Disetujui','Selesai','Dibatalkan']])
    + (mine.length
        ? `<div class="card">${table([
            {h:'No',cls:'t-center'},{h:'Kode Permintaan'},{h:'Tanggal'},{h:'Item',cls:'t-right'},{h:'Status'},{h:'Aksi',cls:'t-right'}
          ], rows)}</div>`
        : `<div class="card">${emptyState('Belum ada permintaan','Permintaan yang Anda ajukan akan muncul di sini.','clipboard')}</div>`);
};

/* ---------------- PROFIL ---------------- */
PAGES_S.profil = () => {
  const u = STAFF;
  return pageHead('Profil Saya', 'Informasi akun dan keamanan')
  + `<div class="grid-2" style="align-items:start">
    <div class="card">
      <div class="card-head"><div><h3>Info Akun</h3><p>Data akun Anda (hanya dapat diubah oleh Admin)</p></div></div>
      <div class="card-pad">
        <div style="display:flex;align-items:center;gap:15px;padding-bottom:18px;border-bottom:1px solid var(--line-2);margin-bottom:6px">
          <span class="avatar" style="width:60px;height:60px;border-radius:15px;font-size:20px">${u.initials}</span>
          <div><div style="font-size:17px;font-weight:700">${u.name}</div><div class="t-muted mono" style="font-size:13px">${u.email}</div></div>
        </div>
        <dl class="dl">
          <div class="dl-row"><dt>Nama Lengkap</dt><dd>${u.name}</dd></div>
          <div class="dl-row"><dt>Email</dt><dd class="mono" style="font-weight:500">${u.email}</dd></div>
          <div class="dl-row"><dt>Divisi</dt><dd>${u.divisi}</dd></div>
          <div class="dl-row"><dt>Role</dt><dd><span class="badge badge-ok b-plain">${u.role}</span></dd></div>
          <div class="dl-row"><dt>Status Akun</dt><dd><span class="badge badge-ok">Aktif</span></dd></div>
        </dl>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><h3>Ganti Password</h3><p>Setelah berhasil, Anda akan keluar dan perlu login kembali</p></div></div>
      <div class="card-pad">
        <div style="display:flex;flex-direction:column;gap:16px">
          ${pwFieldS('Password Saat Ini','Masukkan password saat ini')}
          ${pwFieldS('Password Baru','Min. 8 karakter, huruf + angka')}
          ${pwFieldS('Konfirmasi Password Baru','Ulangi password baru')}
          <div class="card" style="background:var(--surface-2);box-shadow:none;padding:12px 14px;display:flex;gap:10px;align-items:flex-start">
            <span style="color:var(--accent);flex-shrink:0">${icon('shield','ico-20')}</span>
            <div class="t-muted" style="font-size:12.5px">Gunakan minimal 8 karakter, kombinasi huruf dan angka.</div>
          </div>
          <button class="btn btn-dark btn-block" style="height:44px">${icon('lock')} Ubah Password</button>
        </div>
      </div>
    </div>
  </div>`;
};
function pwFieldS(label, ph){
  return `<div class="field"><label>${label}</label>
    <div class="input-wrap">
      <input class="input" type="password" placeholder="${ph}" style="padding-right:42px">
      <button class="eye" data-eye>${icon('eye')}</button>
    </div></div>`;
}
