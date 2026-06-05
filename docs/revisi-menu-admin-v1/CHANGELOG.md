# Revisi Menu Admin v1

**Tanggal:** 2026-05-31
**Branch:** main
**Author:** TrafalgarDiky

---

## Latar Belakang

Setelah revisi staff (v1), ditemukan masalah serupa pada sisi admin:

1. **Halaman Daftar Permintaan admin kosong** — permintaan dari staff tidak muncul di menu admin meskipun dashboard admin menunjukkan angka yang bertambah saat staff membuat permintaan.
2. **Data barang dummy E2E test** masih ada di database — 5 barang dengan kode format `ATK-LP-*` dan `ATK-LS-*` yang merupakan sisa pengujian E2E, bukan data produksi.

---

## Perubahan yang Dilakukan

### 1. Bug Fix — `frontend/src/pages/admin/PermintaanListPage.jsx`

**Root cause (sama persis dengan bug staff):**

Backend `permintaan.service.js` fungsi `listPermintaan` mengembalikan:
```js
return {
  items: rows.map(...),  // key: items
  meta: buildListMeta({ page, limit, total }),
}
```

Sedangkan `barang.service.js` mengembalikan:
```js
return {
  data: rows.map(...),   // key: data
  meta: buildListMeta({ page, limit, total }),
}
```

Frontend admin salah mengikuti pola barang:

```js
// SEBELUM (salah — data?.data selalu undefined untuk endpoint permintaan)
const rows = data?.data ?? []

// SESUDAH (benar)
const rows = data?.items ?? []
```

**Lokasi:** `frontend/src/pages/admin/PermintaanListPage.jsx` baris 43

**Dampak fix:** Seluruh permintaan dari staff kini muncul di tabel Daftar Permintaan admin, lengkap dengan kolom Kode, Peminta, Divisi, Tanggal, Status, dan tombol Detail untuk proses approve/reject.

---

### 2. Hapus Data Barang E2E Test dari Database

**Data yang dihapus (5 barang):**

| Kode Barang | Nama Barang |
|---|---|
| ATK-LP-A-1779985053101 | Laporan Pengeluaran A |
| ATK-LP-B-1779985053101 | Laporan Pengeluaran B |
| ATK-LP-A-1779985064090 | Laporan Pengeluaran A |
| ATK-LP-B-1779985064090 | Laporan Pengeluaran B |
| ATK-LS-1779985142379   | Laporan Stok E2E      |

**Record terkait yang ikut dihapus:**

| Tabel | Jumlah Record Dihapus |
|---|---|
| `log_stok` | 5 |
| `stok_masuk` | 1 |
| `barang` | 5 |

**Proses penghapusan:**

Dilakukan dalam satu transaksi atomik via Prisma agar konsisten. Urutan hapus harus sesuai constraint `onDelete: Restrict`:

```
1. DELETE FROM log_stok   WHERE barang_id IN (5 id test)
2. DELETE FROM stok_masuk WHERE barang_id IN (5 id test)
3. DELETE FROM barang     WHERE id        IN (5 id test)
```

Jika tidak dihapus berurutan, PostgreSQL akan menolak dengan error `violates RESTRICT setting of foreign key constraint`.

**Data yang tersisa di database (barang sah):**

| Kode | Nama |
|---|---|
| ATK-001 | Pulpen Standard |
| ATK-002 | Kertas A4 |
| ATK-003 | Stapler |
| ATK-004 | Pensil 2B |
| ATK-005 | Spidol Whiteboard |

---

## Tidak Ada Perubahan Backend

Semua endpoint backend tetap sama. Bug ini murni kesalahan pembacaan response di layer frontend.

---

## Ringkasan File Diubah

| File | Jenis Perubahan |
|---|---|
| `frontend/src/pages/admin/PermintaanListPage.jsx` | Bug fix: `data?.data` → `data?.items` |
| Database tabel `barang`, `log_stok`, `stok_masuk` | Hapus 5 data dummy E2E test |
