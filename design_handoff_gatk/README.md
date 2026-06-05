# Handoff: GATK — Sistem Informasi Gudang ATK

Paket ini berisi **desain referensi** (prototipe HTML/CSS/JS) untuk aplikasi GATK,
beserta dokumentasi presisi agar dapat diimplementasikan **persis** di codebase nyata.

> ⚠️ **Penting:** File HTML di folder ini adalah **prototipe visual/UX**, bukan kode produksi
> untuk disalin mentah. Tugasnya: **mereproduksi tampilan & perilaku ini** di stack target
> (React + Vite + JavaScript + TailwindCSS + shadcn/ui) memakai pola & komponen library tersebut.
> Prototipe = sumber kebenaran visual (pixel-perfect).

---

## Cara pakai dengan Claude Code di VSCode

1. **Install Claude Code** (extension VSCode atau CLI): https://docs.claude.com/claude-code
2. Buka folder project React Anda di VSCode (atau folder kosong untuk project baru).
3. **Salin seluruh folder `design_handoff_gatk/` ini ke dalam root project** Anda.
4. Buka Claude Code, lalu tempel **prompt** di bagian paling bawah README ini.
5. Claude Code akan membaca file di `design_handoff_gatk/` (HTML + `assets/`) sebagai acuan
   dan membangun komponen React + Tailwind + shadcn/ui yang identik.
6. Untuk membandingkan hasil: buka prototipe `design_handoff_gatk/GATK Admin.html` di browser
   berdampingan dengan app React Anda.

---

## Fidelity

**High-fidelity (hifi).** Warna, tipografi, spacing, radius, bayangan, dan interaksi sudah final.
Recreate UI **pixel-perfect**. Semua nilai ada di bagian *Design Tokens* di bawah.

---

## Stack Target

- **Framework:** React + Vite
- **Bahasa:** JavaScript (BUKAN TypeScript) — `.jsx`, tanpa type annotations
- **Styling:** TailwindCSS
- **Komponen UI:** shadcn/ui
- **Routing:** react-router-dom
- **Ikon:** lucide-react (prototipe memakai ikon gaya Lucide; lihat `assets/icons.js`)
- **Font:** Plus Jakarta Sans (UI) + JetBrains Mono (angka/kode) via Google Fonts

---

## Design Tokens

Sumber asli: `assets/app.css` (blok `:root`). Petakan ke `tailwind.config.js` + CSS variables.

### Warna — Netral (cool slate)
| Token | Hex | Pakai untuk |
|---|---|---|
| `--bg` | `#eef1f5` | Latar kanvas konten |
| `--surface` | `#ffffff` | Kartu, panel, input |
| `--surface-2` | `#f7f9fb` | Header tabel, hover row, fill lembut |
| `--ink` | `#0e1726` | Teks utama |
| `--ink-2` | `#3c4658` | Teks sekunder |
| `--muted` | `#6b7689` | Teks redup / label |
| `--faint` | `#98a2b3` | Placeholder, nomor baris |
| `--line` | `#e4e8ee` | Border |
| `--line-2` | `#eef1f5` | Border halus / pemisah |

### Warna — Sidebar (navy gelap)
| Token | Hex |
|---|---|
| `--side` | `#0e1421` |
| `--side-2` | `#161d2e` |
| `--side-line` | `rgba(255,255,255,.07)` |
| `--side-ink` | `#c5cdda` |
| `--side-muted` | `#6a748a` |

### Warna — Aksen (biru korporat) & Semantik
| Token | Hex |
|---|---|
| `--accent` | `#2563eb` |
| `--accent-600` (hover) | `#1d4fd7` |
| `--accent-soft` (bg lembut) | `#e7eefe` |
| `--accent-ink` | `#1c46c4` |
| Sukses (ok) | teks `#15803d` · bg `#dcf3e3` · border `#b7e3c4` |
| Peringatan (warn) | teks `#b45309` · bg `#fcefcf` · border `#f3dca0` |
| Bahaya (danger) | teks `#c0341b` · bg `#fce4df` · border `#f4c2b8` |
| Info | teks `#1d6fb8` · bg `#dceefb` · border `#b3ddf5` |

### Tipografi
- **UI/Judul:** `'Plus Jakarta Sans'`, weight 400–800.
- **Angka/Kode (SKU, stok, tanggal, kode permintaan):** `'JetBrains Mono'` (`font-feature-settings:"tnum"`).
- Skala: page title 23px/800; card title 15.5px/700; body 13.5–14px; label uppercase 10.5–11px tracking .1em.

### Radius, Shadow, Spacing
- Radius: `--radius:13px`, `--radius-sm:9px`, `--radius-lg:18px`; tombol 10px; input 10px.
- Shadow kartu: `0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)`.
- Shadow modal: `0 24px 60px -18px rgba(14,23,38,.34)`.
- Sidebar width 256px; rail (terlipat) 76px; topbar height 64px.
- Padding konten halaman: 30px 40px.

---

## Arsitektur & Layout Umum (Admin & Staff)

`AppShell` = **Sidebar** (kiri, navy) + **Main** (Topbar sticky + area konten `#view`).

- **Sidebar:** brand "GATK / Gudang ATK" di atas (klik logo → lipat jadi rail 76px, simpan preferensi di localStorage). Menu dikelompokkan per seksi dengan label uppercase. Item aktif: bg `rgba(255,255,255,.07)` + indikator aksen kiri 3px + ikon biru `#8fb0fb`. Saat rail: label teks disembunyikan, ikon di tengah, badge jadi titik.
- **Topbar:** kosong di kiri (breadcrumb DIHAPUS), kanan = ikon notifikasi + ikon profil. Klik profil → **DropdownMenu**: header (nama+email), "Info Akun" (→ halaman Profil), "Logout".
- **Responsif ≤860px:** sidebar jadi drawer overlay (rail default), klik logo membuka penuh + backdrop.

---

## Peran & Navigasi

### Admin (`GATK Admin.html`) — user: Admin GATK / IT
Sidebar berkelompok:
- **(tanpa label)** Dashboard
- **Inventori:** Data Barang · Log Stok · Restock Barang
- **Permintaan:** Daftar Permintaan (badge "2") · Monitoring Tugas
- **Laporan:** Pengeluaran · Posisi Stok · Mutasi Stok
- **Kelola:** Manajemen User

### Staff (`GATK Staff.html`) — user: Staff Demo / HR
Sidebar berkelompok:
- **(tanpa label)** Dashboard
- **Inventori:** Katalog ATK
- **Permintaan:** Permintaan (badge jumlah keranjang) · Riwayat Permintaan
- Profil hanya via dropdown topbar (tidak di sidebar)
- Topbar Staff punya **ikon keranjang** dengan badge jumlah → klik menuju halaman Permintaan.

---

## Daftar Halaman (Screens)

> Konten/teks & data dummy ada di `assets/data.js`. Ganti dengan data dari API.

### LOGIN / DAFTAR (`GATK Login.html`)
- Kartu split-panel di tengah; **kiri = form**, **kanan = panel biru** (gradien `#14306e→#1d4fd7→#3f74f0`).
- **Animasi slider** `.65s cubic-bezier(.65,0,.35,1)`: klik DAFTAR/MASUK → overlay menggeser, form login↔daftar bertukar.
- Form **Masuk:** Email, Password (toggle lihat), checkbox "Ingat saya", tombol Masuk.
- Form **Daftar:** Nama Lengkap, Email, Password (hint min 8 karakter), **Role** (segmented: Admin/Staff/Petugas), **Divisi** (select: IT, HR, GA, Keuangan, Operasional, Umum), tombol Daftar → toast "menunggu verifikasi".
- Panel biru: wordmark "GATK", heading "Halo!"/"Selamat Datang Kembali", tombol ghost putih, daftar fitur.
- Login routing (demo): email mengandung `staff`/`petugas` → Staff, selain itu → Admin.

### DASHBOARD Admin
- 4 KPI card: Total SKU (5), Total Unit Stok (269), Stok Menipis (0), Menunggu Persetujuan (2). Tiap card: label uppercase, nilai mono 30px/800, ikon kanan-atas dalam kotak tint.
- Grid 2 kolom: **Pergerakan Stok** (bar chart 7 hari + 3 baris aktivitas) · kolom kanan: **Perlu Tindakan** (daftar permintaan menunggu + tombol Review) & **Stok Perlu Perhatian** (progress bar per barang).

### DATA BARANG (Admin)
- Header + tombol **Tambah Barang** (buka Dialog form: Kode auto, Kategori, Nama, Satuan, Stok Awal, Stok Minimum → tambah ke tabel).
- Toolbar: search + filter kategori. Tabel: No, Kode (pill mono), Nama, Kategori, Satuan, Stok, Min, Status (badge Normal/Menipis/Habis), Aksi (Edit).

### LOG STOK (Admin)
- Toolbar search + filter tipe. Tabel: Waktu, Kode, Nama, Tipe (badge), Perubahan (+/− berwarna), Referensi, Oleh, Sisa.

### RESTOCK BARANG (Admin)
- Card form "Tambah Stok Masuk": Barang (select), Jumlah Masuk, Sumber, Tanggal, tombol Simpan.
- Tabel "Riwayat Stok Masuk": Tanggal, Kode, Nama, Jumlah (+), Sumber (badge), Oleh.

### DAFTAR PERMINTAAN (Admin)
- Toolbar search + filter status. Tabel: No, Kode Permintaan, Peminta, Divisi, Tanggal, Item, Status, Aksi (Detail → **Dialog** detail item + tombol Setujui/Tolak untuk status Menunggu).

### MONITORING TUGAS (Admin)
- Tabel: No, Kode, Peminta, Divisi, Lokasi, Status, Dibuat, Diperbarui.

### LAPORAN — Pengeluaran / Posisi Stok / Mutasi Stok (Admin)
- **Pengeluaran:** date range + 2 KPI + tabel barang keluar.
- **Posisi Stok:** 3 KPI (Total Barang, Total Unit, Low Stock) + tabel stok + progress bar + status.
- **Mutasi Stok:** date range + 4 KPI (Total Log, Permintaan, Restock, Penyesuaian) + tabel Masuk/Keluar/Net.

### MANAJEMEN USER (Admin)
- Toolbar search + filter role + filter status. (TIDAK ada tombol Tambah User.)
- Tabel: No, Nama (avatar+email), Divisi, Role (badge), Status (badge), Aksi.
- Aksi per status: **Menunggu** → Verifikasi + **Tolak**; **Aktif** → **Nonaktifkan**; **Nonaktif/Ditolak** → Aktifkan; semua → Detail (Dialog).

### KATALOG ATK (Staff)
- Grid kartu (auto-fill minmax 228px). Tiap kartu: placeholder gambar (kotak striped + ikon + kode), tag kategori, nama, stok, tombol **Minta Barang**.
- Klik kartu/tombol → **Dialog detail barang**: nama, badge stok+satuan, deskripsi (`item.desc`), stepper "Jumlah Diminta" (− / +, clamp 1..stok), tombol **Masukkan Keranjang** + **Batalkan**.

### PERMINTAAN / Keranjang (Staff)
- Kosong → empty state + tombol buka katalog.
- Isi → grid 2 kolom: daftar barang (stepper + hapus) · **Ringkasan** (jenis, total unit, pemohon) + tombol **Ajukan Permintaan** (buat PR baru status Menunggu → ke Riwayat + toast).

### RIWAYAT PERMINTAAN (Staff)
- Tabel: No, Kode, Tanggal, Item, Status, Aksi (Detail + Batalkan untuk Menunggu).

### PROFIL (Admin & Staff)
- Grid 2 kolom: **Info Akun** (avatar, nama, email, Divisi, Role badge, Status) · **Ganti Password** (3 field password + hint + tombol).

---

## Interaksi & Behavior

- **Navigasi SPA:** klik menu sidebar / `data-nav` → render halaman ke `#view`. Di React: react-router routes.
- **Lipat sidebar:** klik brand → toggle rail 76px, transisi `grid-template-columns .28s`, simpan di localStorage `gatk-nav`.
- **Slider login:** transform `.65s cubic-bezier(.65,0,.35,1)`.
- **Dropdown profil:** toggle `.open`, tutup saat klik di luar / navigasi.
- **Keranjang Staff:** state array (kode, nama, satuan, stok, qty); badge topbar + nav update tiap perubahan; submit → buat permintaan baru, kosongkan keranjang, toast.
- **Status badge:** Disetujui/Aktif/Normal=hijau · Menunggu/Menipis=amber · Ditolak/Habis=merah · Selesai/Info=biru · Nonaktif=slate.
- **Toast:** muncul dari bawah-tengah, hilang ~2.6s.
- Semua hit target ≥ 40px; teks tabel ≥ 13.5px.

---

## State Management (saran)

- `auth`: user aktif `{ name, email, role, divisi, initials }` → menentukan shell (Admin/Staff) & routing.
- `items` (master barang), `requests` (permintaan), `users`, `stocklog` — dari API (lihat bentuk objek di `assets/data.js`).
- `cart` (Staff): item permintaan + qty.
- `navCollapsed` (localStorage), `profileMenuOpen`, `activeRoute`.

---

## Peta Komponen → shadcn/ui

| Elemen prototipe | shadcn/ui |
|---|---|
| Tabel data | `Table` |
| Modal detail / form Tambah Barang / detail barang | `Dialog` |
| Slide-over (opsional) | `Sheet` |
| Tombol | `Button` (+ variant: primary, outline, ghost, danger-outline) |
| Dropdown profil | `DropdownMenu` |
| Badge status | `Badge` |
| Input / textarea | `Input` |
| Select (Divisi, filter) | `Select` |
| Role (Admin/Staff/Petugas) | `RadioGroup` (gaya segmented) |
| Checkbox "Ingat saya" | `Checkbox` |
| KPI / panel / kartu katalog | `Card` |
| Toast | `Sonner` atau `useToast` |
| Tabs Masuk/Daftar | `Tabs` (atau custom segmented) |
| Ikon | `lucide-react` |

---

## Assets

- `assets/gatk-hero.png` — ilustrasi watercolor ATK + wordmark GATK (dipakai sebagai opsi background login; saat ini login final memakai panel slider biru). Sediakan jika ingin variasi background.
- Ikon: prototipe memakai set SVG gaya **Lucide** (`assets/icons.js`). Di React pakai `lucide-react` (nama mirip: box, history, truck, clipboard, monitor, trending-down, database, shuffle, users, user, log-out, search, plus, package, alert-triangle, clock, check-circle, bell, shield, shopping-cart, image, dll).
- Font: Plus Jakarta Sans + JetBrains Mono (Google Fonts).

---

## Files dalam paket ini

- `GATK Login.html` — halaman Masuk/Daftar (slider).
- `GATK Admin.html` — panel Admin (semua menu).
- `GATK Staff.html` — panel Staff (katalog + keranjang + riwayat).
- `assets/app.css` — **design system lengkap** (token, komponen, layout) — acuan utama styling.
- `assets/icons.js` — definisi ikon (acuan nama ikon Lucide).
- `assets/data.js` — bentuk data & data dummy.
- `assets/ui.js`, `assets/pages.js`, `assets/pages-staff.js`, `assets/app.js`, `assets/app-staff.js` — render & logika prototipe (acuan perilaku).
- `CLAUDE.md` — catatan stack & desain (letakkan juga di root project Anda).

---

## PROMPT siap-tempel untuk Claude Code

```
Saya punya prototipe desain HTML/CSS/JS di folder `design_handoff_gatk/`. Implementasikan
PERSIS (pixel-perfect) ke project ini dengan stack: React + Vite + JavaScript (BUKAN
TypeScript) + TailwindCSS + shadcn/ui + react-router-dom + lucide-react.

Langkah:
1. Baca `design_handoff_gatk/README.md` dan `design_handoff_gatk/assets/app.css` sebagai
   sumber kebenaran design token & gaya. Buka file HTML (Login/Admin/Staff) untuk acuan
   layout & interaksi.
2. Setup Tailwind config + CSS variables dari Design Tokens di README (warna, font Plus
   Jakarta Sans + JetBrains Mono, radius, shadow). Inisialisasi shadcn/ui (base color Slate).
3. Bangun AppShell (Sidebar navy yang bisa dilipat jadi rail + Topbar dengan dropdown profil).
   Sidebar berkelompok sesuai peran (Admin vs Staff) berdasarkan user.role.
4. Implementasikan semua halaman sesuai bagian "Daftar Halaman", pakai komponen shadcn/ui
   sesuai tabel "Peta Komponen". Gunakan data dummy dari `assets/data.js` dulu (siapkan lapisan
   API agar mudah disambungkan nanti).
5. Implementasikan interaksi: navigasi SPA (react-router), lipat sidebar (simpan localStorage),
   slider login Masuk/Daftar, dropdown profil, keranjang Staff (badge + halaman Permintaan),
   form Tambah Barang, aksi user (Verifikasi/Tolak/Nonaktifkan), toast.
6. Pastikan responsif (sidebar jadi drawer ≤860px) dan hit target ≥40px.

Bandingkan hasil dengan membuka file HTML prototipe di browser. Jangan menyalin HTML mentah —
recreate dengan komponen React + Tailwind + shadcn/ui yang rapi & reusable.
```
