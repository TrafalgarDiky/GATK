# Day 3 - GATK Project Log (Bagian 1)

**Tanggal:** Lanjutan setelah Day 2 (~Mei 2026, multi-sesi)
**Project:** GATK (Sistem Informasi Gudang Alat Tulis Kantor)
**Phase yang Dicatat:** Phase 2 (Auth & RBAC) + Phase 3 (Master Data) + Phase 4 (Workflow Permintaan)
**Catatan:** Ini **bagian 1 dari 2**. Lanjut Phase 5–6 di [`day-4.md`](day-4.md).

---

## Daftar Isi

1. Konteks & Status Setelah Phase 1
2. Arsitektur Backend (Locked)
3. Phase 2 — Auth & RBAC
4. Phase 3.1 — Barang (Master ATK)
5. Phase 3.2 — User Management
6. Phase 3.3 — Stok Management
7. Phase 4 — Workflow Permintaan
8. Router & File Map (Sampai Phase 4)
9. Testing E2E (Sampai Phase 4)
10. Keputusan Penting (Locked)
11. Lanjut ke Day 4

---

## 1. Konteks & Status Setelah Phase 1

### 1.1 Yang Sudah Ada (dari Day 1–2)

- PostgreSQL + Prisma schema (8 tabel, 5 enum)
- Seed: `admin@gatk.dev`, `staff@gatk.dev`, `petugas@gatk.dev` + 5 barang ATK
- Express skeleton, env Zod, ESLint clean
- Locked bisnis: **stok turun saat approve**, bukan saat tugas selesai

### 1.2 Target Day 3 (Bagian 1)

Membangun **API bisnis inti** sampai admin bisa approve/reject permintaan dan stok berkurang secara atomic.

### 1.3 Hasil Akhir Bagian 1

| Phase | Status |
|-------|--------|
| 2 — Auth & RBAC | ✅ COMPLETE |
| 3.1 — Barang | ✅ COMPLETE |
| 3.2 — User | ✅ COMPLETE |
| 3.3 — Stok | ✅ COMPLETE |
| 4 — Permintaan | ✅ COMPLETE |

---

## 2. Arsitektur Backend (Locked)

### 2.1 Layer (Wajib)

```
Request → validator (Zod) → service → controller → route
```

- **Service:** business logic + Prisma + `AppError`
- **Controller:** tipis — parse, panggil service, `sendSuccess()`
- **Response sukses:** `sendSuccess(res, { data, message?, status? })`
- **Error operasional:** `throw new AppError(code, status, message)`

### 2.2 Middleware Chain (Protected Routes)

Urutan **tidak boleh diubah**:

```
authenticate
  → requireActiveAccount
  → requirePasswordFresh
  → authorize(...roles)
```

| Middleware | Fungsi singkat |
|------------|----------------|
| `authenticate` | Verifikasi JWT access token |
| `requireActiveAccount` | Tolak `BELUM_VERIFIKASI` / `DITOLAK` |
| `requirePasswordFresh` | Tolak jika `mustChangePassword=true` (kecuali whitelist auth) |
| `authorize` | RBAC per role |

### 2.3 Konvensi Folder (Aktual)

```
backend/src/
  routes/          ← router per domain
  controllers/
  services/
  validators/
  middlewares/
  utils/           ← app-error, response, jwt, async-handler
  config/          ← env, prisma
```

> Blueprint awal (`modules/`) tidak dipakai — ikuti struktur flat di atas.

---

## 3. Phase 2 — Auth & RBAC

### 3.1 Endpoint `/api/v1/auth`

| Method | Path | Auth | Keterangan |
|--------|------|------|------------|
| POST | `/register` | Public | Staff register → `BELUM_VERIFIKASI` |
| POST | `/login` | Public | Return access + refresh token |
| POST | `/refresh` | Public | Rotate refresh token |
| POST | `/logout` | JWT | Invalidate refresh |
| GET | `/me` | JWT | Profil user (boleh saat must-change) |
| POST | `/change-password` | JWT + aktif | Set password baru, clear flag |

### 3.2 Fitur Keamanan

- Password: bcrypt cost **10**, min **8** karakter
- Access token: **1 hari** | Refresh: **7 hari**
- Admin reset password → `mustChangePassword=true` + temp password 8 char
- Rate limit di login/register (anti brute force)

### 3.3 File Penting

| File | Peran |
|------|-------|
| `services/auth.service.js` | Login, refresh, logout, change password |
| `middlewares/authenticate.js` | JWT verify |
| `middlewares/authorize.js` | Role gate |
| `middlewares/require-active-account.js` | Status akun |
| `middlewares/require-password-fresh.js` | Wajib ganti password |
| `utils/jwt.js` | Sign / verify token |

### 3.4 E2E / Smoke Auth

| Test | Fokus |
|------|-------|
| `e2e-refresh.js` | Refresh token |
| `e2e-logout.js` | Logout |
| `e2e-refresh-logout.js` | Kombinasi |
| `e2e-must-change-password.js` | Lifecycle must-change |

---

## 4. Phase 3.1 — Barang (Master ATK)

### 4.1 Endpoint `/api/v1/barang`

| Method | Path | Role | Keterangan |
|--------|------|------|------------|
| GET | `/` | STAFF, ADMIN, PETUGAS | List + pagination, search, `lowStock` filter |
| GET | `/low-stock` | ADMIN | Semua barang `stok <= stokMinimum` |
| GET | `/:id` | All aktif | Detail |
| POST | `/` | ADMIN | Create |
| PATCH | `/:id` | ADMIN | Update |
| DELETE | `/:id` | ADMIN | Soft business delete / restrict jika dipakai |
| POST | `/:id/image` | ADMIN | Upload gambar (multer, max 5MB) |

### 4.2 Aturan Bisnis

- `stok` & `stokMinimum` integer ≥ 0
- Low-stock: **`stok <= stokMinimum`** (bukan `<`)
- Gambar: `uploads/items/`, JPG/PNG/JPEG

### 4.3 E2E

`e2e-barang-create.js`, `e2e-barang-read.js`, `e2e-barang-update-delete.js`, `e2e-barang-low-stock.js`, `e2e-barang-upload-image.js`

---

## 5. Phase 3.2 — User Management

### 5.1 Endpoint `/api/v1/users` (ADMIN only)

| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/` | List user + filter |
| GET | `/:id` | Detail |
| POST | `/` | Buat STAFF/PETUGAS (`mustChangePassword=true`) |
| PATCH | `/:id` | Update profil/role/divisi |
| DELETE | `/:id` | Hapus (guard: tidak hapus diri sendiri) |
| POST | `/:id/verify` | `BELUM_VERIFIKASI` → `AKTIF` |
| POST | `/:id/reject` | → `DITOLAK` |
| POST | `/:id/reset-password` | Temp password + must-change |

### 5.2 E2E

`e2e-user-create.js`, `e2e-user-read.js`, `e2e-user-update.js`, `e2e-user-delete.js`, `e2e-user-verify-reject.js`, `e2e-user-reset-password.js`

---

## 6. Phase 3.3 — Stok Management

### 6.1 Endpoint `/api/v1/stok` (ADMIN only)

| Method | Path | Keterangan |
|--------|------|------------|
| POST | `/masuk` | Restock atomic: `barang.stok +=`, insert `stok_masuk`, `log_stok` RESTOCK |
| POST | `/penyesuaian` | Adjustment signed (+/-), cegah stok negatif |
| GET | `/log` | Audit `log_stok` (pagination, filter jenis/tanggal) |
| GET | `/masuk` | Riwayat restock |

### 6.2 Aturan Mutasi Stok

- Semua perubahan stok **hanya** lewat `/stok/*` (setelah barang dibuat)
- `log_stok` **immutable** (INSERT only)
- `perubahan` signed: positif masuk, negatif keluar

### 6.3 E2E / Smoke

`e2e-stok-masuk.js`, `e2e-stok-penyesuaian.js`, `e2e-stok-log-read.js`, `e2e-stok-masuk-read.js`, smoke variants

---

## 7. Phase 4 — Workflow Permintaan

### 7.1 State Machine `status_admin`

```
MENUNGGU_ADMIN ──approve──► DISETUJUI_ADMIN ──(tugas SELESAI)──► SELESAI
              └──reject──► DITOLAK_ADMIN
```

Staff cancel hanya di **MENUNGGU_ADMIN**.

### 7.2 Endpoint `/api/v1/permintaan`

| Method | Path | Role | Keterangan |
|--------|------|------|------------|
| POST | `/` | STAFF | Buat permintaan + items (max 20 baris) |
| GET | `/` | STAFF, ADMIN | List (staff = milik sendiri) |
| GET | `/:id` | STAFF, ADMIN | Detail + items |
| POST | `/:id/cancel` | STAFF | Cancel jika MENUNGGU_ADMIN |
| POST | `/:id/lock` | ADMIN | Lock review TTL **15 menit** |
| DELETE | `/:id/lock` | ADMIN | Unlock |
| POST | `/:id/approve` | ADMIN | **Atomic transaction** (lihat 7.3) |
| POST | `/:id/reject` | ADMIN | `catatanAdmin` min **5** karakter |

### 7.3 Approve Flow (Atomic — LOCKED)

Satu `prisma.$transaction`:

1. Re-validate stok cukup
2. Kurangi `barang.stok` per item
3. Insert `log_stok` (`PERMINTAAN_DISETUJUI`, `referensi_id` = permintaan.id)
4. Update permintaan → `DISETUJUI_ADMIN` + approver + timestamp
5. Create `tugas_petugas` (`MENUNGGU`, `petugasId=null`, `lokasiTujuan` = snapshot `divisi` peminta)

**Stok tidak berubah lagi** setelah approve.

### 7.4 Validasi Create

- `jumlahDiminta` tidak boleh > `stok` saat request dibuat
- Kode permintaan: `PR-YYYY-NNN` (service layer)

### 7.5 E2E

`e2e-permintaan-create.js`, `e2e-permintaan-read.js`, `e2e-permintaan-cancel.js`, `e2e-permintaan-lock.js`, `e2e-permintaan-approve-reject.js`

---

## 8. Router & File Map (Sampai Phase 4)

### 8.1 Mount di `routes/index.js`

```
/api/v1/auth
/api/v1/barang
/api/v1/users
/api/v1/stok
/api/v1/permintaan
```

### 8.2 Pola Penamaan File

| Domain | routes | controller | service | validator |
|--------|--------|------------|---------|-----------|
| auth | `auth.routes.js` | `auth.controller.js` | `auth.service.js` | `auth.schema.js` |
| barang | `barang.routes.js` | ... | `barang.service.js` | `barang.schema.js` |
| users | `user.routes.js` | ... | `user.service.js` | `user.schema.js` |
| stok | `stok.routes.js` | ... | `stok.service.js` | `stok.schema.js` |
| permintaan | `permintaan.routes.js` | ... | `permintaan.service.js` | `permintaan.schema.js` |

---

## 9. Testing E2E (Sampai Phase 4)

### 9.1 Cara Run (dari `backend/`)

```powershell
node test/e2e-<nama>.js
npm run lint
```

**Tutorial lengkap test API (manual + otomatis):** [`backend/docs/tutorial-test-api.md`](../backend/docs/tutorial-test-api.md)

Server harus bisa akses DB (`DATABASE_URL` di `.env`). Sebagian test spin server sendiri via `createApp()`.

### 9.2 Akun Seed (Dev)

| Email | Password | Role |
|-------|----------|------|
| admin@gatk.dev | Admin123! | ADMIN |
| staff@gatk.dev | Staff123! | STAFF |
| petugas@gatk.dev | Petugas123! | PETUGAS |

### 9.3 Checklist Regression Phase 4

- [ ] Approve mengurangi stok + ada baris `log_stok` PERMINTAAN_DISETUJUI
- [ ] Tugas otomatis `MENUNGGU` dengan `lokasiTujuan` = divisi staff
- [ ] Reject wajib catatan ≥ 5 char
- [ ] Lock kedaluwarsa 15 menit (service TTL)
- [ ] STAFF tidak bisa approve / lock

---

## 10. Keputusan Penting (Locked)

| ID | Topik | Keputusan |
|----|-------|-----------|
| P4-1 | Stok keluar | Saat **approve**, bukan saat distribusi selesai |
| P4-2 | Lock admin | `assignedAdminId` + `lockedAt`, TTL 15 menit |
| P4-3 | Lokasi tujuan | Snapshot `users.divisi` → `tugas_petugas.lokasiTujuan` |
| P4-4 | Cancel | Hanya `MENUNGGU_ADMIN` |
| P4-5 | Reject | `catatanAdmin` min 5 karakter |
| P3-1 | Pagination default | `limit=10`, max 50 (permintaan) / 100 (stok log) |
| P2-1 | JWT | Access 1d + Refresh 7d |
| P2-2 | Middleware order | authenticate → active → password → authorize |

---

## 11. Lanjut ke Day 4

Bagian 2 mencakup:

- **Phase 5** — Workflow Tugas (pull system, state machine, complete → permintaan SELESAI)
- **Phase 6** — Dashboard per role + Laporan (pengeluaran, stok snapshot, mutasi)
- Status backend siap frontend React/Vite

👉 Baca: [`myDiary/day-4.md`](day-4.md)

---

*Day 3 (bagian 1) — catatan implementasi backend GATK Phase 2–4. Phase 1 tetap di `day-1.md` + `day-2.md`.*
