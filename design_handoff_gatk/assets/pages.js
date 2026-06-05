/* ============================================================
   GATK — page renderers  (return HTML strings)
   ============================================================ */
const PAGES = {};

/* ---------------- DASHBOARD ---------------- */
PAGES.dashboard = () => {
  const totalUnit = DB.items.reduce((s,i)=>s+i.stok,0);
  const low = DB.items.filter(i=>i.stok<=i.min).length;
  const pending = DB.requests.filter(r=>r.status==='Menunggu');
  const maxFlow = Math.max(...DB.weekFlow);
  const bars = DB.weekFlow.map((v,i)=>`<div class="bar" style="height:${Math.round(v/maxFlow*100)}%" title="${DB.weekDays[i]}: ${v} unit"></div>`).join('');
  const xlabels = DB.weekDays.map(d=>`<span>${d}</span>`).join('');

  return pageHead('Dashboard', 'Ringkasan aktivitas gudang ATK — Sabtu, 31 Mei 2026') + `
  <div class="kpi-grid mb-20">
    ${kpi('Total SKU', DB.items.length, 'tint-blue', 'layers', 'Jenis barang terdaftar')}
    ${kpi('Total Unit Stok', totalUnit, 'tint-slate', 'package', '<span class="delta-up">'+icon('trendUp')+'+15</span> minggu ini')}
    ${kpi('Stok Menipis', low, 'tint-amber', 'alert', low?'Perlu restock':'Semua aman')}
    ${kpi('Menunggu Persetujuan', pending.length, 'tint-red', 'clock', 'Permintaan perlu direview')}
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-head">
        <div><h3>Pergerakan Stok</h3><p>Unit keluar — 7 hari terakhir</p></div>
        <div class="ch-right"><span class="badge badge-slate b-plain mono">${DB.weekFlow.reduce((a,b)=>a+b,0)} unit</span></div>
      </div>
      <div class="card-pad">
        <div class="spark">${bars}</div>
        <div class="spark-x">${xlabels}</div>
        <div style="margin-top:18px;border-top:1px solid var(--line-2);padding-top:6px">
          ${actRow('trendDown','tint-red','Permintaan Disetujui','Stok keluar ke divisi','23 transaksi','−31 unit','delta-down')}
          ${actRow('trendUp','tint-green','Restock Masuk','Penambahan stok gudang','0 transaksi','0 unit','')}
          ${actRow('sliders','tint-blue','Penyesuaian','Koreksi stok manual','0 transaksi','0 unit','')}
        </div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:16px">
      <div class="card">
        <div class="card-head">
          <div><h3>Perlu Tindakan</h3><p>${pending.length} permintaan menunggu persetujuan</p></div>
          <div class="ch-right"><a class="btn btn-ghost btn-sm" data-nav="permintaan">Lihat semua ${icon('chevR')}</a></div>
        </div>
        <div style="padding:6px 22px 14px">
          ${pending.map(r=>`<div class="act-row">
            <span class="code-pill">${r.kode}</span>
            <div class="act-main" style="margin-left:4px"><b>${r.peminta}</b><span>${r.divisi} · ${r.items.length} item · ${r.tanggal}</span></div>
            <button class="btn btn-primary btn-sm" data-req="${r.kode}">Review</button>
          </div>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-head"><div><h3>Stok Perlu Perhatian</h3><p>Barang mendekati / di bawah minimum</p></div></div>
        <div style="padding:6px 22px 16px">
          ${DB.items.slice().sort((a,b)=>(a.stok/a.min)-(b.stok/b.min)).slice(0,3).map(it=>{
            const ratio = Math.min(100, Math.round(it.stok/(it.min*3)*100));
            const st = stockStatus(it);
            return `<div style="padding:12px 0;border-bottom:1px solid var(--line-2)">
              <div class="between" style="margin-bottom:8px">
                <div><b style="font-weight:600">${it.nama}</b> <span class="t-muted mono" style="font-size:12px">${it.kode}</span></div>
                <div class="mono" style="font-size:12.5px"><b>${it.stok}</b> <span class="t-muted">/ min ${it.min}</span></div>
              </div>
              <div class="prog"><i style="width:${ratio}%;background:${st==='Normal'?'var(--ok)':st==='Menipis'?'var(--warn)':'var(--danger)'}"></i></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  </div>`;
};

function actRow(ico, tint, title, sub, n, val, deltaCls) {
  return `<div class="act-row">
    <span class="act-ico ${tint}">${icon(ico)}</span>
    <div class="act-main"><b>${title}</b><span>${sub}</span></div>
    <div class="act-val"><div class="n ${deltaCls}">${val}</div><div class="u">${n}</div></div>
  </div>`;
}

/* ---------------- DATA BARANG ---------------- */
PAGES['data-barang'] = () => {
  const rows = DB.items.map((it,i)=>{
    const st = stockStatus(it);
    return [
      `<span class="row-no">${String(i+1).padStart(2,'0')}</span>`,
      `<span class="code-pill">${it.kode}</span>`,
      `<div class="cell-title">${it.nama}</div>`,
      `<span class="t-muted">${it.kategori}</span>`,
      `<span class="t-muted">${it.satuan}</span>`,
      `<span class="t-num t-strong">${it.stok}</span>`,
      `<span class="t-num t-muted">${it.min}</span>`,
      statusBadge(st),
      `<button class="btn btn-outline btn-sm" data-item="${it.kode}">${icon('edit')} Edit</button>`,
    ];
  });
  return pageHead('Data Barang', 'Kelola master data barang ATK di gudang',
      `<button class="btn btn-primary" data-action="add-item">${icon('plus')} Tambah Barang</button>`)
    + toolbar('Cari kode atau nama barang…', [['Semua Kategori','Alat Tulis','Kertas','Perkakas']])
    + `<div class="card">${table([
        {h:'No',cls:'t-center'},{h:'Kode'},{h:'Nama Barang'},{h:'Kategori'},{h:'Satuan'},
        {h:'Stok',cls:'t-right'},{h:'Min',cls:'t-right'},{h:'Status'},{h:'Aksi',cls:'t-right'}
      ], rows)}</div>`;
};

/* ---------------- LOG STOK ---------------- */
PAGES['log-stok'] = () => {
  const tipeBadge = { 'Permintaan':'badge-info', 'Restock':'badge-ok', 'Penyesuaian':'badge-warn' };
  const rows = DB.stocklog.map(l=>[
    `<span class="t-num t-muted">${l.tgl}</span>`,
    `<span class="code-pill">${l.kode}</span>`,
    `<div class="cell-title">${l.nama}</div>`,
    `<span class="badge ${tipeBadge[l.tipe]} b-plain">${l.tipe}</span>`,
    `<span class="t-num ${l.qty<0?'delta-down':'delta-up'}">${l.qty>0?'+':''}${l.qty}</span>`,
    `<span class="t-num t-muted">${l.ref}</span>`,
    `<span class="t-muted">${l.oleh}</span>`,
    `<span class="t-num t-strong">${l.sisa}</span>`,
  ]);
  return pageHead('Log Stok', 'Riwayat seluruh pergerakan stok barang')
    + toolbar('Cari kode, nama, atau referensi…', [['Semua Tipe','Permintaan','Restock','Penyesuaian']])
    + `<div class="card">${table([
        {h:'Waktu'},{h:'Kode'},{h:'Nama Barang'},{h:'Tipe'},
        {h:'Perubahan',cls:'t-right'},{h:'Referensi'},{h:'Oleh'},{h:'Sisa',cls:'t-right'}
      ], rows)}</div>`;
};

/* ---------------- RESTOCK BARANG ---------------- */
PAGES.restock = () => {
  const opts = DB.items.map(i=>`<option>${i.kode} — ${i.nama}</option>`).join('');
  const hist = [
    { tgl:'28/5/2026', kode:'ATK-003', nama:'Stapler Joyko', qty:15, sumber:'Pembelian', oleh:'Petugas Demo' },
    { tgl:'24/5/2026', kode:'ATK-002', nama:'Kertas A4 80gsm', qty:50, sumber:'Pembelian', oleh:'Admin GATK' },
    { tgl:'20/5/2026', kode:'ATK-005', nama:'Spidol Whiteboard', qty:30, sumber:'Donasi', oleh:'Admin GATK' },
  ];
  const rows = hist.map(h=>[
    `<span class="t-num t-muted">${h.tgl}</span>`,
    `<span class="code-pill">${h.kode}</span>`,
    `<div class="cell-title">${h.nama}</div>`,
    `<span class="t-num delta-up">+${h.qty}</span>`,
    `<span class="badge badge-slate b-plain">${h.sumber}</span>`,
    `<span class="t-muted">${h.oleh}</span>`,
  ]);
  return pageHead('Restock Barang', 'Tambah stok masuk ke gudang')
  + `<div class="card mb-20">
      <div class="card-head"><div><h3>Tambah Stok Masuk</h3><p>Catat barang yang masuk ke gudang</p></div></div>
      <div class="card-pad">
        <div style="display:grid;grid-template-columns:1.6fr 1fr 1.2fr 1fr auto;gap:14px;align-items:end">
          <div class="field"><label>Barang</label><select class="select"><option>Pilih barang…</option>${opts}</select></div>
          <div class="field"><label>Jumlah Masuk</label><input class="input" type="number" placeholder="0"></div>
          <div class="field"><label>Sumber</label><input class="input" placeholder="mis. Pembelian, Donasi…"></div>
          <div class="field"><label>Tanggal Masuk</label><input class="input" type="date" value="2026-05-31"></div>
          <button class="btn btn-primary" style="height:42px">${icon('plus')} Simpan</button>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head">
        <div><h3>Riwayat Stok Masuk</h3><p>Catatan restock terakhir</p></div>
        <div class="ch-right"><select class="select" style="height:36px"><option>Semua Barang</option>${opts}</select></div>
      </div>
      ${table([
        {h:'Tanggal'},{h:'Kode'},{h:'Nama Barang'},{h:'Jumlah',cls:'t-right'},{h:'Sumber'},{h:'Oleh'}
      ], rows)}
    </div>`;
};

/* ---------------- DAFTAR PERMINTAAN ---------------- */
PAGES.permintaan = () => {
  const rows = DB.requests.map((r,i)=>[
    `<span class="row-no">${String(i+1).padStart(2,'0')}</span>`,
    `<span class="code-pill">${r.kode}</span>`,
    `<div class="cell-title">${r.peminta}</div>`,
    `<span class="badge badge-slate b-plain">${r.divisi}</span>`,
    `<span class="t-num t-muted">${r.tanggal}</span>`,
    `<span class="t-num">${r.items.length} item</span>`,
    statusBadge(r.status),
    `<button class="btn btn-outline btn-sm" data-req="${r.kode}">Detail ${icon('chevR')}</button>`,
  ]);
  return pageHead('Daftar Permintaan', 'Kelola seluruh permintaan ATK dari staff')
    + toolbar('Cari kode atau nama peminta…', [['Semua Status','Menunggu','Disetujui','Selesai','Ditolak']])
    + `<div class="card">${table([
        {h:'No',cls:'t-center'},{h:'Kode Permintaan'},{h:'Peminta'},{h:'Divisi'},{h:'Tanggal'},
        {h:'Item',cls:'t-right'},{h:'Status'},{h:'Aksi',cls:'t-right'}
      ], rows)}</div>`;
};

/* ---------------- MONITORING TUGAS ---------------- */
PAGES.monitoring = () => {
  const rows = DB.requests.filter(r=>r.status!=='Ditolak').map((r,i)=>[
    `<span class="row-no">${String(i+1).padStart(2,'0')}</span>`,
    `<span class="code-pill">${r.kode}</span>`,
    `<div class="cell-title">${r.peminta}</div>`,
    `<span class="badge badge-slate b-plain">${r.divisi}</span>`,
    `<span class="t-muted">${r.lokasi}</span>`,
    statusBadge(r.status),
    `<span class="t-num t-muted">${r.dibuat}</span>`,
    `<span class="t-num t-muted">${r.diperbarui}</span>`,
  ]);
  return pageHead('Monitoring Tugas', 'Pantau status distribusi barang ke seluruh divisi')
    + toolbar('Cari kode permintaan atau nama peminta…', [['Semua Status','Menunggu','Disetujui','Selesai']])
    + `<div class="card">${table([
        {h:'No',cls:'t-center'},{h:'Kode Permintaan'},{h:'Peminta'},{h:'Divisi'},{h:'Lokasi'},
        {h:'Status'},{h:'Dibuat'},{h:'Diperbarui'}
      ], rows)}</div>`;
};

/* ---------------- LAPORAN: PENGELUARAN ---------------- */
PAGES.pengeluaran = () => {
  const out = DB.items.filter(i=>i.keluar>0);
  const totalUnit = out.reduce((s,i)=>s+i.keluar,0);
  const rows = out.map((it,i)=>[
    `<span class="row-no">${i+1}</span>`,
    `<span class="code-pill">${it.kode}</span>`,
    `<div class="cell-title">${it.nama}</div>`,
    `<span class="t-muted">${it.kategori}</span>`,
    `<span class="t-muted">${it.satuan}</span>`,
    `<span class="t-num delta-down">${it.keluar}</span>`,
  ]);
  return pageHead('Laporan Pengeluaran', 'Rekap pengeluaran ATK berdasarkan permintaan yang disetujui',
      `<button class="btn btn-outline">${icon('download')} Ekspor</button>`)
    + dateRange()
    + `<div class="grid-2 mb-20" style="grid-template-columns:1fr 1fr;max-width:680px">
        ${kpi('Total Jenis Barang', out.length, 'tint-blue', 'layers', 'Barang keluar periode ini')}
        ${kpi('Total Unit Keluar', totalUnit, 'tint-red', 'trendDown', 'Sepanjang periode')}
      </div>
      <div class="card">${table([
        {h:'#',cls:'t-center'},{h:'Kode'},{h:'Nama Barang'},{h:'Kategori'},{h:'Satuan'},{h:'Total Keluar',cls:'t-right'}
      ], rows)}</div>`;
};

/* ---------------- LAPORAN: POSISI STOK ---------------- */
PAGES.posisi = () => {
  const totalUnit = DB.items.reduce((s,i)=>s+i.stok,0);
  const low = DB.items.filter(i=>i.stok<=i.min).length;
  const rows = DB.items.map(it=>{
    const st = stockStatus(it);
    const ratio = Math.min(100, Math.round(it.stok/(it.min*3)*100));
    return [
      `<span class="code-pill">${it.kode}</span>`,
      `<div class="cell-title">${it.nama}</div>`,
      `<span class="t-muted">${it.kategori}</span>`,
      `<span class="t-muted">${it.satuan}</span>`,
      `<div style="display:flex;align-items:center;gap:10px;justify-content:flex-end">
        <div class="prog" style="width:64px"><i style="width:${ratio}%;background:${st==='Normal'?'var(--ok)':st==='Menipis'?'var(--warn)':'var(--danger)'}"></i></div>
        <span class="t-num t-strong">${it.stok}</span></div>`,
      `<span class="t-num t-muted">${it.min}</span>`,
      statusBadge(st),
    ];
  });
  return pageHead('Laporan Posisi Stok', 'Snapshot per 31/5/2026, 13.45',
      `<button class="btn btn-outline">${icon('download')} Ekspor</button>`)
    + `<div class="grid-cols-3 mb-20">
        ${kpi('Total Barang', DB.items.length, 'tint-blue', 'box', 'Jenis terdaftar')}
        ${kpi('Total Unit', totalUnit, 'tint-slate', 'package', 'Akumulasi seluruh stok')}
        ${kpi('Low Stock', low, 'tint-'+(low?'amber':'green'), 'alert', low?'Perlu perhatian':'Semua aman')}
      </div>`
    + toolbar('Cari kode atau nama barang…', [['Semua Status','Normal','Menipis','Habis']])
    + `<div class="card">${table([
        {h:'Kode'},{h:'Nama Barang'},{h:'Kategori'},{h:'Satuan'},
        {h:'Stok',cls:'t-right'},{h:'Min',cls:'t-right'},{h:'Status'}
      ], rows)}</div>`;
};

/* ---------------- LAPORAN: MUTASI STOK ---------------- */
PAGES.mutasi = () => {
  const rows = DB.items.filter(i=>i.masuk||i.keluar).map(it=>{
    const net = it.masuk - it.keluar;
    return [
      `<span class="code-pill">${it.kode}</span>`,
      `<div class="cell-title">${it.nama}</div>`,
      `<span class="t-muted">${it.satuan}</span>`,
      `<span class="t-num delta-up">+${it.masuk}</span>`,
      `<span class="t-num delta-down">−${it.keluar}</span>`,
      `<span class="t-num ${net<0?'delta-down':net>0?'delta-up':'t-muted'}">${net>0?'+':''}${net}</span>`,
    ];
  });
  return pageHead('Laporan Mutasi Stok', 'Riwayat seluruh mutasi stok: restock, penyesuaian, dan permintaan',
      `<button class="btn btn-outline">${icon('download')} Ekspor</button>`)
    + dateRange()
    + `<div class="kpi-grid mb-20">
        ${kpi('Total Log', 23, 'tint-slate', 'history', 'Seluruh transaksi')}
        ${kpi('Permintaan', 23, 'tint-blue', 'clipboard', 'net <span class="delta-down">−31</span>')}
        ${kpi('Restock', 0, 'tint-green', 'trendUp', 'net 0')}
        ${kpi('Penyesuaian', 0, 'tint-amber', 'sliders', 'net 0')}
      </div>
      <div class="card">${table([
        {h:'Kode'},{h:'Nama Barang'},{h:'Satuan'},
        {h:'Masuk',cls:'t-right'},{h:'Keluar',cls:'t-right'},{h:'Net',cls:'t-right'}
      ], rows)}</div>`;
};

function dateRange() {
  return `<div class="card card-pad mb-20" style="display:flex;align-items:end;gap:16px;flex-wrap:wrap">
    <div class="field" style="width:180px"><label>Dari</label><input class="input" type="date" value="2026-05-01"></div>
    <div class="field" style="width:180px"><label>Sampai</label><input class="input" type="date" value="2026-05-31"></div>
    <div class="field" style="flex:1;min-width:120px"><label>&nbsp;</label>
      <div class="t-muted" style="font-size:13px;padding-bottom:11px">Periode: <b class="mono">1 Mei – 31 Mei 2026</b> · 31 hari</div></div>
    <button class="btn btn-dark">Terapkan</button>
  </div>`;
}

/* ---------------- MANAJEMEN USER ---------------- */
PAGES.users = () => {
  const roleBadge = { 'Admin':'badge-info', 'Petugas':'badge-slate', 'Staff':'badge-slate' };
  const rows = DB.users.map((u,i)=>[
    `<span class="row-no">${String(i+1).padStart(2,'0')}</span>`,
    `<div style="display:flex;align-items:center;gap:11px">
        <span class="avatar" style="width:34px;height:34px;border-radius:9px;font-size:12px">${u.initials}</span>
        <div><div class="cell-title">${u.nama}</div><div class="cell-sub mono">${u.email}</div></div></div>`,
    `<span class="badge badge-slate b-plain">${u.divisi}</span>`,
    `<span class="badge ${roleBadge[u.role]} b-plain">${u.role}</span>`,
    statusBadge(u.status),
    userActions(u),
  ]);
  return pageHead('Manajemen User', 'Kelola akun pengguna sistem')
    + toolbar('Cari nama atau email…', [['Semua Role','Admin','Petugas','Staff'],['Semua Status','Aktif','Menunggu','Nonaktif','Ditolak']])
    + `<div class="card">${table([
        {h:'No',cls:'t-center'},{h:'Nama'},{h:'Divisi'},{h:'Role'},{h:'Status'},{h:'Aksi',cls:'t-right'}
      ], rows)}</div>`;
};
function userActions(u){
  let b = '';
  if (u.status === 'Menunggu'){
    b += `<button class="btn btn-primary btn-sm" data-uact="verifikasi" data-uemail="${u.email}">${icon('checkPlain')} Verifikasi</button>`;
    b += `<button class="btn btn-danger-o btn-sm" data-uact="tolak" data-uemail="${u.email}">Tolak</button>`;
  } else if (u.status === 'Aktif'){
    b += `<button class="btn btn-danger-o btn-sm" data-uact="nonaktif" data-uemail="${u.email}">Nonaktifkan</button>`;
  } else if (u.status === 'Nonaktif' || u.status === 'Ditolak'){
    b += `<button class="btn btn-outline btn-sm" data-uact="aktif" data-uemail="${u.email}">Aktifkan</button>`;
  }
  b += `<button class="btn btn-outline btn-sm" data-user="${u.email}">Detail</button>`;
  return `<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${b}</div>`;
}

/* ---------------- PROFIL ---------------- */
PAGES.profil = () => {
  const u = DB.user;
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
          <div class="dl-row"><dt>Role</dt><dd><span class="badge badge-info b-plain">${u.role}</span></dd></div>
          <div class="dl-row"><dt>Status Akun</dt><dd><span class="badge badge-ok">Aktif</span></dd></div>
        </dl>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>Ganti Password</h3><p>Setelah berhasil, Anda akan keluar dan perlu login kembali</p></div></div>
      <div class="card-pad">
        <div style="display:flex;flex-direction:column;gap:16px">
          ${pwField('Password Saat Ini','Masukkan password saat ini')}
          ${pwField('Password Baru','Min. 8 karakter, huruf + angka')}
          ${pwField('Konfirmasi Password Baru','Ulangi password baru')}
          <div class="card" style="background:var(--surface-2);box-shadow:none;padding:12px 14px;display:flex;gap:10px;align-items:flex-start">
            <span style="color:var(--accent);flex-shrink:0">${icon('shield','ico-20')}</span>
            <div class="t-muted" style="font-size:12.5px">Gunakan minimal 8 karakter, kombinasi huruf dan angka. Hindari menggunakan password yang sama dengan akun lain.</div>
          </div>
          <button class="btn btn-dark btn-block" style="height:44px">${icon('lock')} Ubah Password</button>
        </div>
      </div>
    </div>
  </div>`;
};
function pwField(label, ph) {
  return `<div class="field"><label>${label}</label>
    <div class="input-wrap">
      <input class="input" type="password" placeholder="${ph}" style="padding-right:42px">
      <button class="eye" data-eye>${icon('eye')}</button>
    </div></div>`;
}
