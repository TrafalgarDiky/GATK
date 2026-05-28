# Day 4 - GATK Project Log (Bagian 2)

**Tanggal:** ~Mei 2026 (termasuk 28 Mei 2026 — penutupan Phase 6)
**Project:** GATK (Sistem Informasi Gudang Alat Tulis Kantor)
**Phase yang Dicatat:** Phase 5 (Workflow Tugas) + Phase 6 (Dashboard & Laporan)
**Catatan:** Ini **bagian 2 dari 2**. Bagian 1 (Phase 2–4) di [`day-3.md`](day-3.md).

---

## Daftar Isi

1. Konteks Lanjutan
2. Phase 5 — Workflow Tugas
3. Phase 6 — Dashboard (per role)
4. Phase 6 — Laporan
5. Router Lengkap Backend (Setelah Phase 6)
6. Testing E2E Lengkap
7. Lock Decisions Phase 5–6
8. Micro-step Plan yang Sudah Dieksekusi
9. Status Project & Rencana Berikutnya
10. Refleksi Mentor

---

## 1. Konteks Lanjutan

### 1.1 Prasyarat

Phase 4 sudah menghasilkan `tugas_petugas` otomatis saat approve. Phase 5 hanya **melacak distribusi fisik** — **tanpa** mengubah stok lagi.

### 1.2 Hasil Akhir Bagian 2

| Phase | Status |
|-------|--------|
| 5 — Workflow Tugas | ✅ COMPLETE |
| 6 — Dashboard & Laporan | ✅ COMPLETE |
| ESLint backend | ✅ clean |
| E2E per slice | ✅ PASS |

Backend **siap** diintegrasikan ke frontend React/Vite (admin + staff) dan Flutter (petugas).

---

## 2. Phase 5 — Workflow Tugas

### 2.1 State Machine `status_tugas`

```
MENUNGGU ──take──► DIAMBIL ──start-deliver──► SEDANG_DIANTAR ──complete──► SELESAI
         └──release──◄ (hanya dari DIAMBIL, owner)
```

### 2.2 Aturan Bisnis (LOCKED)

| Aturan | Detail |
|--------|--------|
| Pull system | `petugasId` null sampai di-**take** |
| Take anti-race | `updateMany` WHERE `petugasId IS NULL` + status MENUNGGU |
| Release | Hanya **owner** + status **DIAMBIL** |
| Complete | Atomic: tugas SELESAI + permintaan `status_admin` SELESAI |
| Stok | **TIDAK** berubah di complete |
| Monitoring | ADMIN lihat semua tugas |

### 2.3 Endpoint `/api/v1/tugas`

| Method | Path | Role | Keterangan |
|--------|------|------|------------|
| GET | `/available` | PETUGAS | Pool tugas (`MENUNGGU`, `petugasId=null`) |
| GET | `/me` | PETUGAS | Tugas aktif (DIAMBIL / SEDANG_DIANTAR) |
| GET | `/history` | PETUGAS | Riwayat SELESAI milik petugas |
| GET | `/monitoring` | ADMIN | Semua tugas + filter status/search |
| GET | `/:id` | PETUGAS, ADMIN | Detail |
| POST | `/:id/take` | PETUGAS | Ambil tugas (atomic) |
| POST | `/:id/release` | PETUGAS | Lepas tugas |
| POST | `/:id/start-deliver` | PETUGAS | DIAMBIL → SEDANG_DIANTAR |
| POST | `/:id/complete` | PETUGAS | SELESAI + update permintaan |

### 2.4 File Penting

| File | Peran |
|------|-------|
| `services/tugas.service.js` | State transitions, pagination, shaping |
| `validators/tugas.schema.js` | Query list / monitoring |
| `routes/tugas.routes.js` | Chain PETUGAS vs ADMIN |

### 2.5 E2E Phase 5

| File | Cakupan |
|------|---------|
| `e2e-tugas-read-available-me.js` | available + me |
| `e2e-tugas-read-detail-history-monitoring.js` | detail, history, monitoring |
| `e2e-tugas-take-release.js` | take + release |
| `e2e-tugas-deliver-complete.js` | start-deliver + complete → permintaan SELESAI |

---

## 3. Phase 6 — Dashboard (per role)

### 3.1 Tujuan

Endpoint **read-only agregat** untuk polling UI (~20 detik). Bukan pengganti list detail (`/permintaan`, `/tugas`, dll).

### 3.2 Lock Decisions Dashboard

| ID | Keputusan |
|----|-----------|
| L1 | Route terpisah per role: `/admin`, `/staff`, `/petugas` |
| L5 (staff) | Count per status + **5** permintaan terbaru (tanpa nested items) |
| L6 (petugas) | `available` + `active` + `completedTotal` + `completedLast7Days` |
| L10 | Low-stock di admin: **count only** (detail tetap `/barang/low-stock`) |

### 3.3 Endpoint `/api/v1/dashboard`

#### `GET /dashboard/admin` — ADMIN

| Blok | Isi |
|------|-----|
| `inventory` | `skuCount`, `totalUnit`, `lowStockCount` |
| `permintaan` | `pendingCount` (MENUNGGU_ADMIN) |
| `stockMovement` | Counter per `JenisLogStok`, window **7 hari** (`log_stok.createdAt`) |
| `delivery` | `completedCount` permintaan SELESAI (`updatedAt` 7 hari) |

#### `GET /dashboard/staff` — STAFF

```json
{
  "summary": {
    "MENUNGGU_ADMIN": 0,
    "DISETUJUI_ADMIN": 0,
    "DITOLAK_ADMIN": 0,
    "SELESAI": 0,
    "total": 0
  },
  "recentPermintaan": [
    {
      "id": "...",
      "kodePermintaan": "PR-...",
      "statusAdmin": "...",
      "createdAt": "ISO",
      "jumlahItem": 2
    }
  ]
}
```

- Scope: `pemintaId = req.user.id`
- Max 5 baris, `createdAt DESC`
- `jumlahItem` = `_count.items` saja

#### `GET /dashboard/petugas` — PETUGAS

```json
{
  "summary": {
    "availableCount": 0,
    "activeCount": 0,
    "completedTotal": 0,
    "completedLast7Days": 0
  },
  "window": { "days": 7, "from": "ISO", "to": "ISO" }
}
```

| Field | Rule |
|-------|------|
| `availableCount` | `MENUNGGU` + `petugasId=null` |
| `activeCount` | milik petugas + `DIAMBIL` / `SEDANG_DIANTAR` |
| `completedTotal` | semua `SELESAI` milik petugas |
| `completedLast7Days` | `SELESAI` + `updatedAt` dalam 7 hari UTC |

### 3.4 File Dashboard

| File | Peran |
|------|-------|
| `validators/dashboard.schema.js` | Konstanta window / limit |
| `services/dashboard.service.js` | `getAdminDashboard`, `getStaffDashboard`, `getPetugasDashboard` |
| `controllers/dashboard.controller.js` | HTTP handlers |
| `routes/dashboard.routes.js` | RBAC per route |

### 3.5 E2E Dashboard

`e2e-dashboard-admin.js`, `e2e-dashboard-staff.js`, `e2e-dashboard-petugas.js`

---

## 4. Phase 6 — Laporan

### 4.1 Tujuan

Agregat untuk menu **Laporan** admin (export/tabel). Beda dengan `GET /stok/log` yang list detail per baris log.

### 4.2 Lock Decisions Laporan

| ID | Keputusan |
|----|-----------|
| L7 | Pengeluaran **per barang** |
| L8 | `/laporan/stok` snapshot + `/laporan/stok/mutasi` |
| L9 | Default periode: **bulan kalender UTC** |
| L11 | Tanpa pagination |

### 4.3 Endpoint `/api/v1/laporan` (ADMIN only)

#### `GET /laporan/pengeluaran?from=&to=`

- Sumber: `log_stok` where `jenis = PERMINTAAN_DISETUJUI`
- Filter: `createdAt` (waktu approve)
- `totalKeluar = Math.abs(sum perubahan)`
- Sort: `totalKeluar` DESC

```json
{
  "period": { "from": "...", "to": "..." },
  "summary": { "totalBarang": 2, "totalUnitKeluar": 7 },
  "items": [
    {
      "barangId": "...",
      "kodeBarang": "ATK-001",
      "namaBarang": "...",
      "satuan": "pcs",
      "totalKeluar": 5
    }
  ]
}
```

#### `GET /laporan/stok?search=`

- Snapshot **posisi stok saat ini** (`generatedAt`)
- Optional `search` kode/nama
- `isLowStock = stok <= stokMinimum`
- Sort: `kodeBarang` ASC

```json
{
  "generatedAt": "...",
  "summary": { "totalBarang": 10, "totalUnit": 450, "lowStockCount": 2 },
  "items": [
    {
      "barangId": "...",
      "kodeBarang": "...",
      "namaBarang": "...",
      "satuan": "pcs",
      "stok": 4,
      "stokMinimum": 10,
      "isLowStock": true
    }
  ]
}
```

#### `GET /laporan/stok/mutasi?from=&to=`

- Semua jenis `log_stok` dalam periode
- `summary.byJenis`: count + `totalChange` (signed) per jenis
- `items[]` per barang: `masuk`, `keluar`, `netChange`

> Route order: `/stok/mutasi` didaftarkan **sebelum** `/stok` agar tidak tertangkap sebagai `:id`.

### 4.4 File Laporan

| File | Peran |
|------|-------|
| `validators/laporan.schema.js` | `laporanPeriodSchema`, `laporanStokSnapshotSchema`, helper UTC month |
| `services/laporan.service.js` | `getLaporanPengeluaran`, `getLaporanStokSnapshot`, `getLaporanStokMutasi` |
| `controllers/laporan.controller.js` | Handlers |
| `routes/laporan.routes.js` | Mount 3 GET |

### 4.5 Reuse Helper

- `countLowStockBarang()` di-export dari `barang.service.js` untuk dashboard admin

### 4.6 E2E Laporan

`e2e-laporan-pengeluaran.js`, `e2e-laporan-stok.js`

---

## 5. Router Lengkap Backend (Setelah Phase 6)

```
GET  /api/v1/health

/auth          → register, login, refresh, logout, me, change-password
/barang        → CRUD, low-stock, upload image
/users         → CRUD admin, verify, reject, reset-password
/stok          → masuk, penyesuaian, log, list masuk
/permintaan    → create, list, detail, cancel, lock, approve, reject
/tugas         → available, me, history, monitoring, take, release, deliver, complete
/dashboard     → admin, staff, petugas
/laporan       → pengeluaran, stok, stok/mutasi
```

**Belum di Phase 6:** `/device-tokens` (Phase terpisah / mobile prep).

---

## 6. Testing E2E Lengkap

### 6.1 Run Semua (Manual, per file)

```powershell
cd d:\GATK\backend
node test/e2e-dashboard-admin.js
node test/e2e-dashboard-staff.js
node test/e2e-dashboard-petugas.js
node test/e2e-laporan-pengeluaran.js
node test/e2e-laporan-stok.js
# ... plus e2e Phase 2-5 (lihat day-3.md)
npm run lint
```

### 6.2 Pola Test Umum

1. Spin server `createApp().listen(0)`
2. Login seed user → Bearer token
3. Assert status HTTP + shape JSON + aturan bisnis
4. Cleanup data test (hati-hati: jangan delete `barang` yang sudah punya `log_stok` — FK RESTRICT)

### 6.3 Matrix Auth (Representatif)

| Endpoint | STAFF | PETUGAS | no token | mustChange |
|----------|-------|---------|----------|------------|
| `/dashboard/admin` | 403 | 403 | 401 | 403 |
| `/dashboard/staff` | 200 | 403 | 401 | 403 |
| `/dashboard/petugas` | 403 | 200 | 401 | 403 |
| `/laporan/*` | 403 | 403 | 401 | 403 |

---

## 7. Lock Decisions Phase 5–6

### Phase 5

| ID | Keputusan |
|----|-----------|
| T5-1 | Take: `updateMany` anti-race |
| T5-2 | Complete: transaction permintaan SELESAI + tugas SELESAI |
| T5-3 | Stok tidak berubah di complete |
| T5-4 | `lokasiTujuan` snapshot dari divisi peminta (dari Phase 4) |

### Phase 6

| ID | Keputusan |
|----|-----------|
| D6-1 | Dashboard = agregat, bukan duplikasi list panjang |
| D6-2 | Pengeluaran dari `PERMINTAAN_DISETUJUI` only |
| D6-3 | Periode default bulan UTC (`resolveLaporanPeriod`) |
| D6-4 | Mutasi: `masuk` / `keluar` / `netChange` per barang |

---

## 8. Micro-step Plan yang Sudah Dieksekusi

| Step | Deliverable | E2E |
|------|-------------|-----|
| 6.1 | `GET /dashboard/admin` | `e2e-dashboard-admin.js` |
| 6.2 | `GET /dashboard/staff` | `e2e-dashboard-staff.js` |
| 6.3 | `GET /dashboard/petugas` | `e2e-dashboard-petugas.js` |
| 6.4 | `GET /laporan/pengeluaran` | `e2e-laporan-pengeluaran.js` |
| 6.5 | `GET /laporan/stok` + `/stok/mutasi` | `e2e-laporan-stok.js` |

Workflow: **validator → service → controller → route → E2E → eslint → STOP** per step.

---

## 9. Status Project & Rencana Berikutnya

### 9.1 Backend API (Sampai Phase 6)

| Modul blueprint | Status |
|-----------------|--------|
| Auth | ✅ |
| User | ✅ |
| Barang | ✅ |
| Stok | ✅ |
| Permintaan | ✅ |
| Tugas | ✅ |
| Dashboard | ✅ |
| Laporan | ✅ |
| Device Token | ⏳ belum |

### 9.2 Estimasi Roadmap (dari day-1)

| Phase | Nama | Status |
|-------|------|--------|
| 0–1 | Persiapan + Foundation | ✅ |
| 2–4 | Auth → Permintaan | ✅ (day-3) |
| 5–6 | Tugas → Dashboard/Laporan | ✅ (day-4) |
| **7** | **Frontend Web Admin & Staff** | ⏳ **berikutnya** |
| 8 | Mobile Petugas (Flutter) | ⏳ |
| 9 | Testing & Documentation | ⏳ |
| 10 | Deployment Cloudflare Tunnel | ⏳ |

### 9.3 Checklist Mulai Frontend (Phase 7)

- [ ] Vite + React + Tailwind + shadcn/ui
- [ ] Auth context (access token + refresh + logout)
- [ ] Halaman login per role (admin/staff terpisah atau satu gate)
- [ ] Dashboard: panggil `/dashboard/admin` atau `/dashboard/staff`
- [ ] Polling 20s untuk widget angka
- [ ] Menu: Barang, Permintaan, Stok, Laporan, Users (sesuai mockup `docs/rancangan-menu-admin.png`)
- [ ] Base URL API: `/api/v1` (+ tunnel nanti)

### 9.4 Dokumentasi API & Tutorial Test

| File | Isi |
|------|-----|
| [`backend/docs/tutorial-test-api.md`](../backend/docs/tutorial-test-api.md) | **Tutorial lengkap** — REST Client, E2E, curl, troubleshooting |
| `backend/test/auth.http` | Manual test auth (Phase 2) |
| `backend/test/api-samples.http` | Sampel dashboard, laporan, barang, permintaan, tugas |

Disarankan tambah `backend/docs/api-spec.md` per endpoint (URL, method, auth, query, response) — indikator KKP.

---

## 10. Refleksi Mentor

### Apa yang berjalan baik

- **Pola slice + E2E** membuat regression jarang: setiap phase punya test file sendiri.
- **Memisahkan dashboard vs laporan** menghindari endpoint “god object” yang sulit di-maintain.
- **Sumber pengeluaran = `log_stok`** konsisten dengan audit trail Phase 3–4.

### Hal yang perlu diingat pemula

1. **Aggregation ≠ List** — dashboard/laporan pakai `count` / `groupBy`, bukan `findMany` tanpa limit.
2. **Window UTC** — default bulan kalender harus eksplisit (`Date.UTC`), jangan pakai timezone lokal server.
3. **Cleanup E2E** — `barang` dengan `log_stok` tidak bisa di-`delete` (FK RESTRICT); cukup hapus permintaan test atau biarkan barang test.

### Mood meter Day 4

Backend domain logic **utama sudah utuh**. Tantangan berikutnya pindah ke **UX web** dan **alur mobile petugas**, bukan lagi schema besar.

---

*Day 4 (bagian 2) — catatan Phase 5–6. Bagian 1 di [`day-3.md`](day-3.md). Fondasi Phase 0–1 di `day-1.md` + `day-2.md`.*
