# Tutorial — Cara Test API GATK

**Project:** GATK Backend  
**Base URL:** `http://localhost:3000/api/v1`  
**Prasyarat:** Node ≥ 20, PostgreSQL jalan, file `.env` sudah diisi.

---

## Daftar Isi

1. [Apa tujuan dokumen ini?](#1-apa-tujuan-dokumen-ini)
2. [Persiapan sekali (setup)](#2-persiapan-sekali-setup)
3. [Cara 1 — REST Client di Cursor/VS Code (manual, disarankan)](#3-cara-1--rest-client-di-cursorvs-code-manual-disarankan)
4. [Cara 2 — E2E otomatis (Node.js)](#4-cara-2--e2e-otomatis-nodejs)
5. [Cara 3 — curl di terminal](#5-cara-3--curl-di-terminal)
6. [Alur test per role (cheat sheet)](#6-alur-test-per-role-cheat-sheet)
7. [Format response & error](#7-format-response--error)
8. [Troubleshooting](#8-troubleshooting)
9. [Daftar file test di repo](#9-daftar-file-test-di-repo)

---

## 1. Apa tujuan dokumen ini?

| Pertanyaan | Jawaban |
|------------|---------|
| **Bisa test API tanpa frontend?** | **Ya.** Backend sudah punya health check, auth, dan semua modul bisnis. |
| **Input test** | HTTP request (method, URL, header, body) |
| **Output yang dicek** | Status code (200, 401, 403, …) + JSON `success` / `data` / `error` |
| **Kenapa 3 cara?** | Manual (.http) = cepat saat develop; E2E = regression otomatis; curl = CI/script |

---

## 2. Persiapan sekali (setup)

### 2.1 Environment

```powershell
cd d:\GATK\backend
copy .env.example .env
# Edit .env: DATABASE_URL, JWT secrets
```

### 2.2 Database + seed

```powershell
npm install
npx prisma migrate dev
npm run db:seed
```

**Akun demo (DEV ONLY):**

| Email | Password | Role |
|-------|----------|------|
| admin@gatk.dev | Admin123! | ADMIN |
| staff@gatk.dev | Staff123! | STAFF |
| petugas@gatk.dev | Petugas123! | PETUGAS |

### 2.3 Jalankan server

Terminal **terpisah** — biarkan tetap jalan:

```powershell
cd d:\GATK\backend
npm run dev
```

Cek di browser atau REST Client:

```
GET http://localhost:3000/api/v1/health
```

**Harus terlihat:** `success: true`, pesan API running.

---

## 3. Cara 1 — REST Client di Cursor/VS Code (manual, disarankan)

### 3.1 Install extension

- Nama: **REST Client** (Huachao Mao)
- Di Cursor: Extensions → cari "REST Client" → Install

### 3.2 File `.http` di project

| File | Isi |
|------|-----|
| `backend/test/auth.http` | Auth lengkap (register, login, refresh, must-change, …) |
| `backend/test/api-samples.http` | Dashboard, laporan, barang, permintaan, tugas (ringkas) |

### 3.3 Langkah pakai (pola umum)

1. Server sudah `npm run dev` (port **3000**).
2. Buka `test/auth.http`.
3. Jalankan request **`[5] Login admin`** → klik **Send Request**.
4. Di panel response, copy `data.tokens.accessToken`.
5. Paste ke variabel `@accessToken = ...` di baris atas file.
6. Jalankan request protected (mis. `GET /auth/me`, `GET /dashboard/admin`).

**Header wajib untuk route protected:**

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

### 3.4 Middleware chain (kenapa 401 / 403?)

Urutan di route bisnis:

```
authenticate → requireActiveAccount → requirePasswordFresh → authorize(ROLE)
```

| Status | Arti umum |
|--------|-----------|
| **401** | Token tidak ada / invalid / expired |
| **403** `ACCOUNT_NOT_ACTIVE` | Akun belum diverifikasi |
| **403** `PASSWORD_CHANGE_REQUIRED` | Harus ganti password dulu |
| **403** `FORBIDDEN` | Role salah (mis. STAFF hit endpoint ADMIN) |
| **422** | Body/query tidak valid (Zod) |

### 3.5 Contoh cepat — Dashboard admin (Phase 6)

Setelah `@accessToken` terisi:

```http
GET http://localhost:3000/api/v1/dashboard/admin
Authorization: Bearer {{accessToken}}
```

**Harus:** `200`, `data.inventory`, `data.permintaan`, `data.stockMovement`.

---

## 4. Cara 2 — E2E otomatis (Node.js)

### 4.1 Apa itu?

Script di `backend/test/e2e-*.js` yang:

- Membuat server sendiri di port acak (tidak perlu `npm run dev` terpisah)
- Login / hit API / assert status & data
- Print `PASS` / `FAIL` di terminal

### 4.2 Cara run satu file

```powershell
cd d:\GATK\backend
node test/e2e-dashboard-admin.js
```

**Harus terlihat:** `N/N assertions passed`, exit code 0.

### 4.3 Kapan pakai E2E vs .http?

| Situasi | Pakai |
|---------|--------|
| Coba endpoint baru, debug body | `.http` manual |
| Selesai micro-step, pastikan tidak rusak | `e2e-*.js` |
| Sebelum commit besar | `npm run lint` + beberapa e2e terkait |

### 4.4 Contoh per phase

```powershell
# Auth
node test/e2e-refresh-logout.js
node test/e2e-must-change-password.js

# Barang
node test/e2e-barang-create.js

# Permintaan + approve
node test/e2e-permintaan-create.js
node test/e2e-permintaan-approve-reject.js

# Tugas
node test/e2e-tugas-deliver-complete.js

# Phase 6
node test/e2e-dashboard-admin.js
node test/e2e-dashboard-staff.js
node test/e2e-dashboard-petugas.js
node test/e2e-laporan-pengeluaran.js
node test/e2e-laporan-stok.js
```

Database harus sudah di-migrate + seed (script pakai `admin@gatk.dev`, dll.).

---

## 5. Cara 3 — curl di terminal

### 5.1 Health

```powershell
curl http://localhost:3000/api/v1/health
```

### 5.2 Login + simpan token (PowerShell)

```powershell
$login = Invoke-RestMethod -Method POST `
  -Uri "http://localhost:3000/api/v1/auth/login" `
  -ContentType "application/json" `
  -Body '{"email":"admin@gatk.dev","password":"Admin123!"}'

$token = $login.data.tokens.accessToken
$token
```

### 5.3 Request dengan Bearer

```powershell
Invoke-RestMethod -Method GET `
  -Uri "http://localhost:3000/api/v1/dashboard/admin" `
  -Headers @{ Authorization = "Bearer $token" }
```

> Di **cmd.exe** tanpa PowerShell, pakai curl manual atau lebih mudah pakai file `.http`.

---

## 6. Alur test per role (cheat sheet)

### ADMIN — alur lengkap (manual)

```text
1. POST /auth/login          (admin@gatk.dev)
2. GET  /dashboard/admin
3. GET  /barang/low-stock
4. GET  /permintaan          (antrian)
5. POST /permintaan/:id/lock
6. POST /permintaan/:id/approve
7. GET  /tugas/monitoring
8. GET  /laporan/pengeluaran
9. GET  /laporan/stok
10. GET /laporan/stok/mutasi?from=2026-05-01&to=2026-05-31
```

### STAFF

```text
1. POST /auth/login          (staff@gatk.dev)
2. GET  /dashboard/staff
3. POST /permintaan          (body: items[])
4. GET  /permintaan/:id
5. POST /permintaan/:id/cancel   (hanya MENUNGGU_ADMIN)
```

### PETUGAS

```text
1. POST /auth/login          (petugas@gatk.dev)
2. GET  /dashboard/petugas
3. GET  /tugas/available
4. POST /tugas/:id/take
5. POST /tugas/:id/start-deliver
6. POST /tugas/:id/complete   → permintaan jadi SELESAI
```

---

## 7. Format response & error

### Sukses

```json
{
  "success": true,
  "data": { },
  "message": "opsional"
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "from tidak boleh lebih besar dari to",
    "details": [{ "path": "from", "message": "..." }]
  }
}
```

**Validasi query laporan** — `from` harus ≤ `to`, else **422**.

---

## 8. Troubleshooting

| Gejala | Penyebab paling umum | Solusi |
|--------|----------------------|--------|
| ECONNREFUSED | Server tidak jalan | `npm run dev` di folder backend |
| 401 MISSING_TOKEN | Lupa header Authorization | Paste Bearer token |
| 403 FORBIDDEN | Role salah | Login user role yang sesuai |
| 403 PASSWORD_CHANGE_REQUIRED | `mustChangePassword=true` | `POST /auth/change-password` dulu |
| 422 VALIDATION_ERROR | Body/query salah | Baca `error.details` |
| E2E gagal setup seed | DB kosong | `npm run db:seed` |
| Prisma error saat migrate | PostgreSQL mati / URL salah | Cek `DATABASE_URL` di `.env` |

**Dev-only endpoint** (bukan production):

```http
GET http://localhost:3000/api/v1/dev/protected-demo
```

Hanya ada jika `NODE_ENV !== production`.

---

## 9. Daftar file test di repo

### Manual (.http)

- `backend/test/auth.http` — Phase 2 auth lengkap
- `backend/test/api-samples.http` — sampel modul bisnis + Phase 6

### E2E (otomatis)

Lihat folder `backend/test/e2e-*.js` — satu file per fitur/micro-step.

### Dokumentasi project

- `myDiary/day-3.md` — Phase 2–4
- `myDiary/day-4.md` — Phase 5–6 + router lengkap

---

*Tutorial ini bisa diperbarui setiap ada endpoint baru. Untuk spec formal KKP, rencanakan `api-spec.md` per endpoint.*
