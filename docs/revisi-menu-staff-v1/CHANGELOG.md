# Revisi Menu Staff v1

**Tanggal:** 2026-05-31
**Branch:** main
**Author:** TrafalgarDiky

---

## Latar Belakang

Sebelum revisi, menu staff mengalami dua masalah utama:

1. **Halaman Permintaan Saya kosong** — data tidak muncul meskipun permintaan sudah berhasil dibuat dari dashboard.
2. **Alur buat permintaan tidak intuitif** — staff harus masuk ke menu terpisah "Permintaan ATK > Buat Permintaan", tidak terintegrasi dengan katalog barang.

Tujuan revisi: menyesuaikan menu dengan alur yang lebih natural — staff **browse barang → tambah ke keranjang → ajukan permintaan** dalam satu halaman, dan punya halaman **Riwayat Permintaan** yang menampilkan semua riwayat beserta status dan opsi pembatalan.

---

## Struktur Menu Sebelum vs Sesudah

| Sebelum | Sesudah |
|---|---|
| Dashboard | Dashboard |
| Daftar Barang (read-only) | Daftar Barang **(+ cart + ajukan)** |
| Permintaan ATK → Buat Permintaan | ~~Permintaan ATK~~ |
| Permintaan ATK → Lihat Status | Riwayat Permintaan **(+ batalkan inline)** |
| Profil | Profil |
| Logout | Logout |

---

## File yang Diubah

### 1. `frontend/src/api/endpoints/permintaan.js`

Tidak diubah — namun ini adalah **sumber bug**. Fungsi `list()` mengembalikan `r.data.data` yang strukturnya `{ items: [...], meta: {...} }`, bukan `{ data: [...], meta: {...} }` seperti endpoint barang.

---

### 2. `frontend/src/pages/staff/PermintaanListPage.jsx` *(bug fix + UI)*

**Bug fix (root cause halaman kosong):**

```js
// SEBELUM (salah — tidak ada field .data di response permintaan)
const rows = data?.data ?? []

// SESUDAH (benar — backend permintaan.service.js mengembalikan { items, meta })
const rows = data?.items ?? []
```

**Penjelasan bug:** Backend `permintaan.service.js` fungsi `listPermintaan` mengembalikan `{ items: [...], meta: {...} }`, sedangkan `barang.service.js` mengembalikan `{ data: [...], meta: {...} }`. Frontend salah menggunakan pola barang untuk endpoint permintaan.

**UI changes:**
- Judul halaman: `"Permintaan Saya"` → `"Riwayat Permintaan"`
- Hapus tombol `"Buat Permintaan"` dari header (alur pindah ke Daftar Barang)
- Ubah `emptyDescription` agar mengarahkan ke Daftar Barang
- Tambah kolom **Batalkan** inline pada baris dengan `statusAdmin === 'MENUNGGU_ADMIN'`
- Tombol Batalkan memunculkan `ConfirmDialog` konfirmasi sebelum eksekusi

---

### 3. `frontend/src/pages/staff/BarangListPage.jsx` *(major rewrite)*

Halaman ini sebelumnya hanya menampilkan katalog barang (read-only). Sekarang dilengkapi fitur keranjang permintaan:

**State baru:**
- `cart` — array item yang dipilih `{ barangId, namaBarang, kodeBarang, satuan, stok, jumlahDiminta }`
- `cartOpen` — kontrol drawer keranjang

**Tambahan kolom di tabel:**
- Kolom `"Tambah"` dengan status:
  - **Tambah** (default) → klik menambahkan ke keranjang
  - **Ditambahkan** (disabled, warna primer) → sudah ada di keranjang
  - **Habis** (disabled) → stok = 0

**Tombol Keranjang di header:**
- Muncul hanya jika cart tidak kosong
- Menampilkan badge jumlah item
- Klik membuka **Cart Drawer** (panel geser dari kanan)

**Cart Drawer:**
- Daftar item dipilih dengan kontrol kuantitas `−` / input / `+`
- Validasi: jumlah minimal 1, maksimal = stok tersedia
- Tombol hapus per item
- Tombol **"Ajukan Permintaan"** → POST `/api/v1/permintaan`
- Setelah sukses: cart dikosongkan, drawer ditutup, toast sukses

---

### 4. `frontend/src/layouts/Sidebar.jsx` *(label + icon)*

```js
// SEBELUM
{ type: 'link', label: 'Permintaan ATK', path: '/staff/permintaan', icon: ShoppingCart }

// SESUDAH
{ type: 'link', label: 'Riwayat Permintaan', path: '/staff/permintaan', icon: ClipboardList }
```

- Import `ShoppingCart` dihapus (tidak digunakan lagi)

---

### 5. `frontend/src/pages/staff/DashboardPage.jsx` *(navigasi)*

Tombol "Buat sekarang" di empty state tabel Permintaan Terbaru:

```js
// SEBELUM
onClick={() => navigate('/staff/permintaan/buat')

// SESUDAH
onClick={() => navigate('/staff/barang')
```

---

### 6. `frontend/src/router/StaffRoutes.jsx` *(hapus route)*

Route `/permintaan/buat` dan import `PermintaanCreatePage` dihapus karena alur buat permintaan sudah terintegrasi di `BarangListPage`.

```js
// DIHAPUS
import PermintaanCreatePage from '@/pages/staff/PermintaanCreatePage'
<Route path="permintaan/buat" element={<PermintaanCreatePage />} />
```

> File `PermintaanCreatePage.jsx` tetap ada di filesystem, hanya tidak lagi di-route.

---

## Alur Staff Setelah Revisi

```
Dashboard
  └─ Lihat ringkasan (total, menunggu, disetujui, selesai)
  └─ Klik baris Permintaan Terbaru → Detail (/staff/permintaan/:id)
  └─ "Buat sekarang" → /staff/barang

Daftar Barang (/staff/barang)
  └─ Browse katalog barang (paginated, searchable)
  └─ Klik "Tambah" per baris → masuk keranjang
  └─ Klik tombol "Keranjang (N)" → buka drawer
      └─ Atur kuantitas (−/+)
      └─ Hapus item dari keranjang
      └─ Klik "Ajukan Permintaan" → submit ke API

Riwayat Permintaan (/staff/permintaan)
  └─ Tabel semua permintaan (paginated, filter status)
  └─ Klik "Detail" → /staff/permintaan/:id
  └─ Klik "Batalkan" (hanya MENUNGGU_ADMIN) → konfirmasi → cancel API
```

---

## Catatan Teknis

- Tidak ada perubahan backend — semua endpoint tetap sama
- `PermintaanCreatePage.jsx` tidak dihapus dari filesystem (bisa digunakan kembali jika perlu)
- Navigasi dari dashboard ke detail permintaan (`/staff/permintaan/:id`) tetap benar — ini adalah perilaku yang diinginkan
