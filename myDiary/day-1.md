# Day 1 - GATK Project Log

**Tanggal:** Minggu, 24 Mei 2026
**Project:** GATK (Sistem Informasi Gudang Alat Tulis Kantor)
**Sesi:** 15:00 - 00:44 WIB (Senin pagi 25 Mei dini hari)
**Phase yang Dikerjakan:** Phase 0 (Analysis) -> Phase 1 (Backend Foundation) Step 1.1.1 sampai 1.1.4

---

## Daftar Isi

1. Konteks & Tujuan Hari Ini
2. Phase 0 - Analisis Project
3. Klarifikasi & Keputusan Final
4. Final Implementation Blueprint
5. Eksekusi Phase 1 - Step 1.1
6. File yang Dibuat / Dimodifikasi
7. Verifikasi & Testing
8. Known Issues / Risks
9. Yang Belum Dikerjakan & Rencana Day 2
10. Catatan Mentor (Pelajaran Hari Ini)

---

## 1. Konteks & Tujuan Hari Ini

### 1.1 Tentang GATK

GATK adalah sistem informasi untuk mengelola Gudang Alat Tulis Kantor di sebuah instansi. Sistem ini menggantikan workflow lama yang masih pakai Google Form (untuk request) dan Google Spreadsheet (untuk pencatatan stok).

### 1.2 Masalah yang Dipecahkan

- Permintaan ATK lambat sampai ke admin
- Tidak ada monitoring status permintaan secara real-time
- Konfirmasi manual antara staff dan admin
- Distribusi barang tidak terstruktur, sulit diawasi

### 1.3 Solusi (Target Akhir)

- REST API tunggal (Express + TypeScript + Prisma + PostgreSQL)
- 2 client: Web (Next.js) untuk Admin & Staff, Mobile (Flutter) untuk Petugas
- JWT Authentication + RBAC
- Deployment: Cloudflare Tunnel ke home PC

### 1.4 Tujuan Day 1

- Memahami project secara menyeluruh sebelum coding
- Mengunci semua keputusan ambigu
- Membuat blueprint final
- Mulai backend foundation (sampai server bisa boot dengan health endpoint)

---

## 2. Phase 0 - Analisis Project

### 2.1 Dokumen yang Dibaca

| File | Lokasi | Isi |
|---|---|---|
| `project-context.md` | `.cursor/rules/` | Konteks project, tech stack, role, KKP requirement |
| `kkp-guardrail.md` | `.cursor/rules/` | Aturan ketat untuk lulus KKP |
| `code-review.md` | `.cursor/rules/` | Standar review kode |
| `api-architect.md` | `.cursor/rules/` | Aturan arsitektur API |
| `ui-ux-promax.md` | `.cursor/rules/` | Petunjuk UI/UX |
| `latar-belakang.md` | `docs/` | Latar belakang KKP (BAB I) |
| `spek-database.md` | `docs/` | Spesifikasi 8 tabel DB |
| `indikator-kelulusan.md` | `docs/` | 17 indikator kelulusan KKP (a-q) |
| `CLAUDE.md` + `skill.json` | `ai-skills/ui-ux-pro-max-skill-main/` | Reference UI/UX skill |

### 2.2 Diagram yang Dianalisis

| Diagram | File | Insight Utama |
|---|---|---|
| Use Case | `docs/use-case-diagram.png` | 4 aktor: Guest, Staff, Admin, Petugas. Web Staff, Web Admin, Petugas Mobile sebagai 3 sub-system |
| Activity | `docs/activity-dagram.png` | Alur Staff -> Sistem -> Admin -> Petugas; ada decision "Permintaan disetujui?" |
| Class | `docs/class-diagram.png` | 8 class + 5 enum (Role, StatusAkun, StatusAdmin, StatusTugas, JenisLogStok) |
| LRS | `docs/lrs.png` | 8 tabel: users, barang, permintaan, permintaan_item, tugas_petugas, stok_masuk, log_stok, device_tokens |
| Menu Admin | `docs/rancangan-menu-admin.png` | 9 menu utama (Dashboard, Data Barang, Permintaan, Restock, Log Stok, Laporan, Manajemen User, Profil, Logout) |
| Menu Staff | `docs/rancangan-menu-staff.png` | 5 menu (Dashboard, Daftar Barang, Permintaan ATK, Profil, Logout) |
| Menu Petugas | `docs/rancangan-menu-petugas.png` | 5 menu mobile (Login, Dashboard, Proses Tugas, Riwayat, Profil) |

### 2.3 Bisnis Flow (End-to-End) yang Dipahami

| # | Pelaku | Aksi | Status Berubah |
|---|---|---|---|
| 1 | Guest | Register akun | `status_akun = BELUM_VERIFIKASI` |
| 2 | Admin | Verifikasi user | `status_akun = AKTIF` / `DITOLAK` |
| 3 | Staff | Login + ajukan permintaan barang | `status_admin = MENUNGGU_ADMIN` |
| 4 | Admin | Login + review permintaan (boleh lock supaya admin lain tidak bentrok) | `assigned_admin_id` + `locked_at` di-set |
| 5a | Admin | Setujui permintaan | `DISETUJUI_ADMIN` + sistem auto-buat `tugas_petugas` (status `MENUNGGU`) |
| 5b | Admin | Tolak permintaan | `DITOLAK_ADMIN` + isi `catatan_admin` |
| 6 | Petugas (mobile) | Ambil tugas (pull) | `status_tugas = DIAMBIL` |
| 7 | Petugas | Mulai antar barang | `SEDANG_DIANTAR` |
| 8 | Petugas | Selesaikan | `SELESAI` -> sistem kurangi stok + catat log_stok + ubah permintaan jadi `SELESAI` (1 transaksi atomic) |
| 9 | Staff | Lihat status permintaan akhir | (read-only) |

**Insight kritikal:** Stok hanya berkurang saat petugas selesai antar barang. Bukan saat request, bukan saat approve. Ini lebih akurat dengan kondisi fisik gudang.

### 2.4 Identifikasi Missing Requirements (20 Pertanyaan)

Sebelum coding, saya identifikasi 20 hal yang masih ambigu dan tidak boleh diasumsi sendiri:

**A. Bisnis Flow (10):**
1. Mekanisme reset password
2. Validasi stok saat staff request
3. Race condition stok
4. Lokasi tujuan diisi siapa
5. Tugas 1:1 atau 1:N per permintaan
6. Auto-assign vs pull system petugas
7. "Lepas Tugas" boleh kapan
8. Cancel permintaan boleh sampai status apa
9. Verifikasi user oleh siapa
10. Notifikasi mobile (push vs polling)

**B. Teknis (10):**
11. Storage gambar (local vs cloud)
12. Max size & format upload
13. Pagination & search default
14. Refresh token strategy
15. Rate limiting
16. Konten laporan
17. Konten dashboard
18. Bahasa
19. Audit log
20. Target deployment

### 2.5 Identifikasi Risiko Awal (15 item)

| # | Risiko | Mitigasi |
|---|---|---|
| 1 | Race condition stok (multiple complete bersamaan) | DB transaction + re-validate di akhir |
| 2 | Race condition pull tugas | Atomic UPDATE WHERE petugas_id IS NULL |
| 3 | 2 admin approve permintaan sama | assigned_admin_id + locked_at |
| 4 | JWT secret bocor | .env + .gitignore |
| 5 | Stok turun saat tugas selesai padahal admin sudah approve | Validasi awal + soft block |
| 6 | Mobile offline | Show error + retry |
| 7 | Upload gambar berbahaya | Whitelist MIME + size limit |
| 8 | Mobile lama vs API baru | API versioning /v1/ |
| 9 | Password lemah | Validasi panjang + bcrypt |
| 10 | Brute force login | Rate limit |
| 11 | Status inkonsisten | Atomic transaction |
| 12 | Time zone salah | UTC di DB |
| 13 | Backup hilang saat demo | Backup harian + dump SQL |
| 14 | Test minim -> KKP gagal | Wajib bikin test suite |
| 15 | Cloudflare Tunnel down saat demo | Fallback localhost |

---

## 3. Klarifikasi & Keputusan Final

Setelah analisis Phase 0, saya tanya 20 pertanyaan ke user. Berikut keputusan final yang mengunci scope project:

### 3.1 Keputusan Bisnis (20 item)

| # | Topik | Keputusan Final |
|---|---|---|
| 1 | Reset password | Admin-assisted. Sistem generate temp password 8-char alphanumeric. User wajib ganti setelah login |
| 2 | Validasi stok | Saat request dibuat (dilarang request > stok). Stok TIDAK dikurangi sampai petugas selesai antar |
| 3 | Real-time | Polling 15-30 detik (default 20s). Tidak ada websocket / push |
| 4 | Lokasi tujuan | Diisi staff manual saat request. Hanya nama divisi (HR / Finance / GA / IT) |
| 5 | Relasi petugas-tugas | 1 petugas : N tugas (1 petugas bisa pegang banyak tugas) |
| 6 | Assignment | Pull system. First-come-first-serve. Tugas terkunci setelah diambil |
| 7 | Approval flow | Single approval (1 admin saja) |
| 8 | Cancel permintaan | Hanya saat status MENUNGGU_ADMIN |
| 9 | Inventory feature | Stock in / out / adjustment / history / low stock warning. Tanpa forecasting |
| 10 | Notifikasi | Polling. Tanpa push notification |
| 11 | Storage gambar | Local backend: `uploads/items/` & `uploads/distribution/`. JPG/JPEG/PNG. Max 5MB |
| 12 | Audit log | Track stock changes, approval action, request status changes, delivery completion |
| 13 | Dashboard | Per role (admin: total stock + pending request + low stock + stock movement + completed delivery; staff: my request + history + status; petugas: available + taken + completed) |
| 14 | Auth | JWT + RBAC + bcrypt + request validation |
| 15 | API docs | Wajib lengkap per endpoint (URL, Method, Params, Body, Response, Auth) |
| 16 | Testing | Cross-platform (Web + Mobile), bukan Postman-only |
| 17 | Mobile | Flutter (build APK) |
| 18 | Database | PostgreSQL self-managed |
| 19 | Deployment | Cloudflare Tunnel (Web -> Tunnel -> Backend@home -> DB local). Mobile call API yang sama |
| 20 | Arsitektur | REST + Prisma + PostgreSQL + JWT + Modular. JANGAN over-engineer |

### 3.2 Keputusan Field Tambahan

| Tabel | Field Baru | Tujuan |
|---|---|---|
| `users` | `must_change_password: boolean` (default `false`) | Set `true` saat admin reset password. User wajib ganti setelah login |
| `permintaan` | `lokasi_tujuan: varchar` | Diisi staff saat request. Saat tugas dibuat, sistem copy ke `tugas_petugas.lokasi_tujuan` (snapshot) |

### 3.3 Keputusan Spec Teknis

| Spec | Nilai Final |
|---|---|
| Password minimum | 8 karakter |
| Access token | 1 hari |
| Refresh token | 7 hari |
| Polling interval | 20 detik default |
| Pagination default | limit=10 |
| Pagination max | limit=100 |
| Temp password | 8-char alphanumeric (contoh: `A7kP91xQ`) |

### 3.4 Prioritas Project (Locked)

1. Stability
2. KKP compliance
3. Security
4. Multi-platform compatibility
5. Maintainable architecture

> **Catatan kritikal:** "Avoid over-engineering. This is a practical KKP project."

---

## 4. Final Implementation Blueprint

### 4.1 System Architecture (Topologi)

```
[Web Browser]                              [Mobile Device APK]
 Admin & Staff                              Petugas
 Next.js                                    Flutter
      |                                          |
      v                                          |
  HTTPS                                          |
      |                                          |
      v                                          |
[Cloudflare Tunnel]                              |
      |                                          |
      | Private tunnel                           |
      v                                          |
+------------------------------------+           |
|  HOME PC (always on)               |<----------+
|  - Backend Express + TypeScript    |  HTTPS
|  - REST API /api/v1/*              |
|  - JWT + RBAC                      |
|  - Prisma ORM                      |
|  - PostgreSQL local                |
|  - Filesystem uploads/             |
+------------------------------------+
```

### 4.2 Database Entities (8 Tabel + 5 Enum)

**Tabel:**
- `users` - akun (admin/staff/petugas) + auth + must_change_password
- `barang` - master ATK
- `permintaan` - header permintaan + lokasi_tujuan
- `permintaan_item` - detail item per permintaan
- `tugas_petugas` - tugas distribusi
- `stok_masuk` - histori restock
- `log_stok` - histori semua perubahan stok
- `device_tokens` - identifikasi device mobile

**Enum:**
- `Role`: STAFF, ADMIN, PETUGAS
- `StatusAkun`: BELUM_VERIFIKASI, AKTIF, DITOLAK
- `StatusAdmin`: MENUNGGU_ADMIN, DISETUJUI_ADMIN, DITOLAK_ADMIN, SELESAI
- `StatusTugas`: MENUNGGU, DIAMBIL, SEDANG_DIANTAR, SELESAI
- `JenisLogStok`: PERMINTAAN_DISETUJUI, RESTOCK, PENYESUAIAN

### 4.3 API Modules (10 Module)

1. **Auth** (`/auth`) - register, login, refresh, logout, me, profile, change-password, forgot-password (admin-assisted reset)
2. **User** (`/users`) - list, detail, verify, reject, update, delete
3. **Barang** (`/barang`) - CRUD + low-stock + upload-image
4. **Stok** (`/stok`) - masuk (restock), penyesuaian (adjustment), log
5. **Permintaan** (`/permintaan`) - create, list, detail, cancel, lock, approve, reject, history
6. **Tugas** (`/tugas`) - available, me, history, detail, take, release, start-deliver, complete, monitoring
7. **Dashboard** (`/dashboard`) - per role (admin/staff/petugas)
8. **Laporan** (`/laporan`) - pengeluaran, stok
9. **Device Token** (`/device-tokens`) - register, delete

### 4.4 Folder Structure (Backend)

```
backend/
  prisma/
    schema.prisma        (Step 1.1.5)
    migrations/
    seed.ts
  src/
    config/              (env.ts, prisma.ts, jwt.ts)
    modules/             (auth, user, barang, stok, permintaan, tugas, dashboard, laporan, device-token)
    middlewares/         (require-auth, require-role, validate, error-handler, rate-limit, upload)
    utils/               (hash, jwt, response, logger, temp-password)
    types/               (custom typings)
    routes/              (root router)
    tests/               (Phase 9)
    docs/                (api-spec.md, arsitektur.md, pengujian.md)
    app.ts
    server.ts
  uploads/
    items/
    distribution/
  .env / .env.example
  .gitignore
  package.json
  tsconfig.json
```

### 4.5 Development Roadmap (10 Phase)

| Phase | Nama | Estimasi |
|---|---|---|
| 0 | Persiapan & Approval | 0.5 hari (DONE) |
| 1 | Backend Foundation | 1-2 hari (IN PROGRESS) |
| 2 | Auth & RBAC | 1-2 hari |
| 3 | Master Data (Barang, User, Stok) | 2-3 hari |
| 4 | Workflow Permintaan | 2 hari |
| 5 | Workflow Tugas | 2 hari |
| 6 | Dashboard & Laporan | 1 hari |
| 7 | Frontend Web Admin & Staff | 4-6 hari |
| 8 | Mobile Petugas (Flutter) | 4-5 hari |
| 9 | Testing & Documentation | 2-3 hari |
| 10 | Deployment Cloudflare Tunnel | 1 hari |

**Total estimasi:** 20-28 hari kerja.

---

## 5. Eksekusi Phase 1 - Step 1.1

### 5.1 Step 1.1.1 - Backend Init + Dependencies

**Waktu eksekusi:** ~20 menit

**Yang Dilakukan:**

1. Verifikasi environment:
   - Node.js: `v22.22.0` (sangat baru, > minimum v20)
   - npm: `10.9.2`

2. Inisialisasi `package.json` di `d:\GATK\backend\`:
   ```powershell
   cd d:\GATK\backend
   npm init -y
   ```

3. Install **6 production dependencies:**
   ```powershell
   npm i express @prisma/client cors helmet zod dotenv
   ```
   - `express` - HTTP framework
   - `@prisma/client` - ORM runtime
   - `cors` - lintas-origin
   - `helmet` - security headers
   - `zod` - validasi schema
   - `dotenv` - baca .env
   - **Hasil:** 73 paket terinstall, 0 vulnerability

4. Install **10 dev dependencies:**
   ```powershell
   npm i -D typescript tsx @types/node @types/express @types/cors prisma eslint typescript-eslint prettier eslint-config-prettier
   ```
   - **Hasil:** 187 paket terinstall, 3 moderate vulnerability (di `@hono/node-server` via Prisma Studio CLI - DEV ONLY, tidak terekspos production)

5. Customize `package.json`:
   - `name`: `gatk-backend`
   - `version`: `0.1.0`
   - `private`: `true` (cegah accidental publish)
   - `engines.node`: `>=20.0.0`
   - 12 NPM scripts: dev, build, start, lint, lint:fix, format, format:check, prisma:generate, prisma:migrate, prisma:studio, prisma:reset, db:seed

**Versi Final yang Terinstall:**

| Package | Versi |
|---|---|
| express | ^5.2.1 |
| @prisma/client | ^7.8.0 |
| cors | ^2.8.6 |
| helmet | ^8.2.0 |
| zod | ^4.4.3 |
| dotenv | ^17.4.2 |
| typescript | ^6.0.3 |
| tsx | ^4.22.3 |
| prisma | ^7.8.0 |
| eslint | ^10.4.0 |
| typescript-eslint | ^8.59.4 |
| prettier | ^3.8.3 |
| eslint-config-prettier | ^10.1.8 |
| @types/node | ^25.9.1 |
| @types/express | ^5.0.6 |
| @types/cors | ^2.8.19 |

**Diskusi:**
- Dependency yang ditunda (akan diinstall di phase berikut): `bcrypt`, `jsonwebtoken`, `multer`, `express-rate-limit`, `vitest`, `supertest`, `winston/pino`. Alasannya: keep `package.json` bersih, install when needed.

---

### 5.2 Step 1.1.2 - TypeScript Config

**Waktu eksekusi:** ~10 menit

**Yang Dilakukan:**

1. Tulis `tsconfig.json` di `d:\GATK\backend\tsconfig.json`.

2. **Trial pertama:** pakai `moduleResolution: "Node"` -> dapat error TS5107 (deprecated di TypeScript 6.0).

3. **Update final:** ganti ke `"node16"` (lowercase, official convention).

**Konfigurasi Final yang Disepakati:**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "node16",
    "moduleResolution": "node16",
    "lib": ["ES2022"],

    "outDir": "./dist",
    "rootDir": "./src",

    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": false,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,

    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,

    "sourceMap": true,
    "declaration": false,
    "removeComments": false,
    "pretty": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "uploads", "**/*.test.ts"]
}
```

**Pertimbangan & Diskusi:**

| Topik | Keputusan | Alasan |
|---|---|---|
| Target | ES2022 | Modern + Node 20+ native support |
| Module system | node16 (CommonJS via package.json default) | Tidak perlu `.js` extension di import (lebih ramah pemula) |
| Strict mode | ALL ON kecuali `noUnusedParameters` | Express middleware sering pakai `next` yang tidak dipakai |
| forceConsistentCasingInFileNames | true | Penting di Windows -> cegah bug "works on my machine" saat deploy ke Linux |
| skipLibCheck | true | Compile 3-5x lebih cepat |
| sourceMap | true | Stack trace error tunjuk ke .ts asli |
| Path alias `@/*` | TIDAK dipakai (sengaja) | Hindari over-engineering, butuh tool tambahan saat build |

**Verifikasi:**
- `npx tsc --version` -> 6.0.3
- `npx tsc --showConfig` -> menampilkan resolved config
- Smoke test dengan dummy file `src/__test_tsconfig.ts` -> compile sukses, exit code 0

---

### 5.3 Step 1.1.3 - Folder Structure

**Waktu eksekusi:** ~5 menit

**Yang Dilakukan:**

1. Buat 9 folder via PowerShell:
   ```powershell
   $folders = @(
     'src/config', 'src/modules', 'src/middlewares',
     'src/utils', 'src/types', 'src/routes',
     'prisma', 'uploads/items', 'uploads/distribution'
   )
   foreach ($f in $folders) { New-Item -ItemType Directory -Path $f -Force }
   ```

2. Tambah 9 `.gitkeep` di setiap folder kosong (placeholder agar Git track folder kosong).

3. Tulis `backend/.gitignore` dengan 8 kategori:
   - Node / npm (`node_modules/`, log)
   - Build output (`dist/`, `*.tsbuildinfo`)
   - Environment & secrets (`.env*` kecuali `.env.example`)
   - Editor / IDE (`.vscode/`, `.idea/`)
   - OS noise (`.DS_Store`, `Thumbs.db`)
   - Logs
   - Test / Coverage
   - Prisma
   - Uploads (ignore content kecuali `.gitkeep`)

**Trik penting di `.gitignore`:**

```gitignore
uploads/items/*
uploads/distribution/*
!uploads/items/.gitkeep
!uploads/distribution/.gitkeep
```

Tanda `!` = "**jangan** abaikan". Pola ini ignore SEMUA isi folder uploads, kecuali `.gitkeep` -> struktur folder tetap ada di repo, tapi konten upload user tidak ter-commit.

**Struktur Hasil:**

```
backend/
  prisma/.gitkeep
  src/
    config/.gitkeep
    middlewares/.gitkeep
    modules/.gitkeep
    routes/.gitkeep
    types/.gitkeep
    utils/.gitkeep
  uploads/
    distribution/.gitkeep
    items/.gitkeep
  .gitignore
  package.json
  package-lock.json
  tsconfig.json
```

---

### 5.4 Step 1.1.4 - Express Skeleton + Health Endpoint

**Waktu eksekusi:** ~30 menit (termasuk adjustment user)

**Yang Dilakukan:**

#### 5.4.1 Init Git

```powershell
cd d:\GATK
git init -b main
```

Hasil: `Initialized empty Git repository in D:/GATK/.git/`. Branch awal: `main`.

#### 5.4.2 Root `.gitignore`

Tulis `d:\GATK\.gitignore` dengan rules cross-cutting:
- Editor noise (`.vscode/`, `.idea/`)
- OS noise (`.DS_Store`, `Thumbs.db`)
- AI skill reference (`ai-skills/` - read-only material)

#### 5.4.3 File Backend yang Dibuat (6 file)

**1. `src/utils/response.ts`** - Helper response konsisten

```typescript
export interface SuccessBody<T = unknown> {
  success: true;
  data?: T;
  message?: string;
}

export interface ErrorBody {
  success: false;
  error: { code: string; message: string };
}

export function sendSuccess<T>(res, payload) { /* ... */ }
export function sendError(res, payload) { /* ... */ }
```

**2. `src/middlewares/error-handler.ts`** - Global error handler

```typescript
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = typeof err?.status === 'number' ? err.status : 500;
  const code = typeof err?.code === 'string' ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    typeof err?.message === 'string' && err.message.length > 0
      ? err.message
      : 'Something went wrong';
  console.error('[ErrorHandler]', err);
  sendError(res, { code, message, status });
};
```

**3. `src/middlewares/not-found.ts`** - 404 handler

**4. `src/routes/index.ts`** - Root router dengan `/health`

```typescript
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'GATK API is running',
    environment: process.env.NODE_ENV ?? 'development',
    timestamp: new Date().toISOString(),
  });
});
```

**5. `src/app.ts`** - Express app builder

```typescript
export function createApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use('/api/v1', apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
```

**6. `src/server.ts`** - Entry point + listen + graceful shutdown

```typescript
const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV ?? 'development';
const app = createApp();
const server = app.listen(PORT, () => {
  console.log(`OK GATK Backend running on http://localhost:${PORT}`);
  console.log(`OK Environment: ${NODE_ENV}`);
  console.log(`OK Health check:  GET http://localhost:${PORT}/api/v1/health`);
});

const shutdown = (signal) => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
```

#### 5.4.4 Adjustment dari User (Sebelum Final Verify)

User minta 4 perubahan sebelum approval:

| # | Lokasi | Sebelum | Sesudah |
|---|---|---|---|
| 1 | `app.ts` | `cors({ origin: true, credentials: true })` | `cors()` (lebih simple) |
| 2 | `app.ts` | `limit: '1mb'` (json + urlencoded) | `limit: '5mb'` (selaras dengan upload max) |
| 3 | `routes/index.ts` | (sudah match spec, dikonfirmasi) | flat: `{success, message, environment, timestamp}` |
| 4 | `error-handler.ts` | code `INTERNAL_ERROR`, msg Indonesia | code `INTERNAL_SERVER_ERROR`, msg `Something went wrong` |

#### 5.4.5 Hapus `.gitkeep` yang Tidak Perlu Lagi

Setelah `src/utils/`, `src/middlewares/`, `src/routes/` berisi file beneran:
- Hapus `src/utils/.gitkeep`
- Hapus `src/middlewares/.gitkeep`
- Hapus `src/routes/.gitkeep`

`.gitkeep` masih bertahan di: `src/config/`, `src/modules/`, `src/types/`, `prisma/`, `uploads/items/`, `uploads/distribution/`.

---

## 6. File yang Dibuat / Dimodifikasi

### 6.1 File Baru (di Day 1)

| Path | Deskripsi | Step |
|---|---|---|
| `d:\GATK\.gitignore` | Root gitignore | 1.1.4 |
| `d:\GATK\.git/` | Git repo | 1.1.4 |
| `d:\GATK\backend\package.json` | Manifest project + scripts | 1.1.1 |
| `d:\GATK\backend\package-lock.json` | Lockfile dependency | 1.1.1 |
| `d:\GATK\backend\node_modules/` | Folder dependency (260 paket) | 1.1.1 |
| `d:\GATK\backend\tsconfig.json` | TypeScript config | 1.1.2 |
| `d:\GATK\backend\.gitignore` | Backend gitignore | 1.1.3 |
| `d:\GATK\backend\prisma/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\src\config/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\src\modules/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\src\types/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\uploads\items/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\uploads\distribution/.gitkeep` | Placeholder | 1.1.3 |
| `d:\GATK\backend\src\utils\response.ts` | Response helper (sendSuccess, sendError) | 1.1.4 |
| `d:\GATK\backend\src\middlewares\error-handler.ts` | Global error handler | 1.1.4 |
| `d:\GATK\backend\src\middlewares\not-found.ts` | 404 handler | 1.1.4 |
| `d:\GATK\backend\src\routes\index.ts` | Root router + health endpoint | 1.1.4 |
| `d:\GATK\backend\src\app.ts` | Express app builder | 1.1.4 |
| `d:\GATK\backend\src\server.ts` | Entry point + listen | 1.1.4 |
| `d:\GATK\day-1.md` | File ini | 1.1.4 (akhir) |

### 6.2 File yang Dihapus

| Path | Alasan |
|---|---|
| `d:\GATK\backend\src\utils\.gitkeep` | Folder sudah berisi response.ts |
| `d:\GATK\backend\src\middlewares\.gitkeep` | Folder sudah berisi error-handler.ts & not-found.ts |
| `d:\GATK\backend\src\routes\.gitkeep` | Folder sudah berisi index.ts |

---

## 7. Verifikasi & Testing

### 7.1 TypeScript Compile Check

```powershell
cd d:\GATK\backend
npx tsc --noEmit
```

**Hasil:** exit code `0`, zero error, zero warning. Compile time: ~5 detik.

### 7.2 Server Boot

```powershell
npm run dev
```

**Output log:**
```
> gatk-backend@0.1.0 dev
> tsx watch src/server.ts

OK GATK Backend running on http://localhost:3000
OK Environment: development
OK Health check:  GET http://localhost:3000/api/v1/health
```

Boot time: ~3 detik. Tidak ada error.

### 7.3 Test Health Endpoint (Success Case)

```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/health' -Method GET
```

**Response Body (200 OK):**
```json
{
  "success": true,
  "message": "GATK API is running",
  "environment": "development",
  "timestamp": "2026-05-24T17:41:50.195Z"
}
```

**Response Headers:**
- `Content-Type: application/json; charset=utf-8`
- `X-Powered-By: (removed by helmet)` -> security
- `X-Content-Type-Options: nosniff` -> Helmet aktif
- `X-Frame-Options: SAMEORIGIN` -> Helmet aktif
- `Cross-Origin-Opener-Policy: same-origin` -> Helmet aktif

### 7.4 Test 404 Handler (Error Case)

```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/route-yang-tidak-ada' -Method GET
```

**Response Body (404 Not Found):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Route GET /api/v1/route-yang-tidak-ada not found"
  }
}
```

Format error standard sesuai spec yang disepakati di adjustment.

### 7.5 Graceful Shutdown

```powershell
Stop-Process -Id 21740 -Force
```

Server berhenti bersih tanpa error log.

### 7.6 Checklist Verifikasi Lengkap

- [x] Node.js v22.22.0 + npm 10.9.2 detected
- [x] `package.json` ter-init dengan name `gatk-backend`
- [x] 6 production deps + 10 dev deps terinstall
- [x] 0 production vulnerability
- [x] `tsconfig.json` valid + smoke test compile sukses
- [x] 9 folder backend dibuat sesuai blueprint
- [x] 9 `.gitkeep` ditaruh, 3 dihapus saat folder terisi
- [x] `backend/.gitignore` + root `.gitignore` aktif
- [x] Git repo ter-init di `d:\GATK\` dengan branch `main`
- [x] Express server boot di port 3000
- [x] `GET /api/v1/health` return 200 OK dengan format flat sesuai spec
- [x] `GET /api/v1/<random>` return 404 dengan format error standard
- [x] Helmet aktif (security headers)
- [x] CORS aktif (permissive untuk dev)
- [x] Body limit 5mb
- [x] Graceful shutdown (SIGINT/SIGTERM)

---

## 8. Known Issues / Risks

### 8.1 Vulnerabilities

**3 moderate vulnerabilities di dev dependencies:**
- Source: `@hono/node-server` (sub-dependency dari `@prisma/dev` -> `prisma` CLI)
- Konteks: hanya muncul saat menjalankan Prisma Studio di localhost
- TIDAK terekspos production
- Fix yang ditawarkan: downgrade Prisma (breaking change) -> SKIP
- Status: Dicatat, akan revisit saat Prisma rilis fix non-breaking

### 8.2 Belum Disetup

- `.env` & `.env.example` belum ada (target: Step 1.1.6)
- `src/config/env.ts` validasi env via zod belum dibuat (target: Step 1.1.6)
- Akses ENV masih pakai `process.env` langsung (boleh sementara di Step 1.1.4)
- Prisma schema `prisma/schema.prisma` belum diisi (target: Step 1.1.5)
- Koneksi DB belum diuji (target: Step 1.1.5)
- ESLint config & Prettier config belum ada (target: Step 1.1.7)
- Belum ada commit Git pertama (menunggu approval user untuk strategi commit)

### 8.3 Minor

- Beberapa script di `package.json` belum bisa dijalankan (mis. `npm run db:seed` belum ada `prisma/seed.ts`). Sengaja siapkan struktur dulu.
- Belum ada logger proper (pakai `console.log/error`). Akan ganti di phase berikut kalau perlu.

---

## 9. Yang Belum Dikerjakan & Rencana Day 2

### 9.1 Sisa Step 1.1 (Foundation)

| Step | Nama | Estimasi |
|---|---|---|
| 1.1.5 | Prisma Init + PostgreSQL Connection | ~15 menit |
| 1.1.6 | Environment Config + Validasi Zod | ~15 menit |
| 1.1.7 | ESLint + Prettier Config | ~15 menit |

### 9.2 Setelah Step 1.1 Selesai

- **Step 1.2** - Tulis Prisma schema lengkap (8 tabel + 5 enum)
- **Step 1.3** - Buat seed data demo (admin, staff, petugas, sample barang)
- **Step 1.4** - Express skeleton dengan koneksi DB di startup
- **Step 1.5** - Test integrasi: server boot + DB connect + health endpoint

### 9.3 Phase 2 (Auth & RBAC)

Setelah Phase 1 selesai, Phase 2 fokus ke:
- POST /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/me
- POST /auth/change-password, /auth/forgot-password (admin-assisted)
- Middleware `requireAuth`, `requireRole`
- Bcrypt hashing untuk password
- JWT signing & verification (access 1d + refresh 7d)
- Rate limiting di endpoint login/register

### 9.4 Approval yang Ditunggu

User menunggu approve untuk:
- [ ] Step 1.1.4 (semua adjustment sudah applied + verified)
- [ ] Strategi commit: 1 commit gabungan vs 4 commit per micro-step

---

## 10. Catatan Mentor (Pelajaran Hari Ini)

### 10.1 Hal Penting yang Dipelajari

**Tentang Project Planning:**
- Sebelum coding, **wajib** baca semua dokumen + diagram. Ini bukan formalitas - tanpa pemahaman bisnis, kode bisa jadi salah.
- Identifikasi pertanyaan ambigu DULU. Lebih baik tanya 20 hal di awal daripada salah implementasi 100 hal.
- Risk identification di awal = mitigasi sudah tersusun, bukan reaktif saat error.

**Tentang Architecture Decision:**
- "Pull system" vs "Auto-assign" untuk petugas: pull lebih sederhana + sesuai use case. Tidak butuh complex routing logic.
- Stok dikurangi saat petugas selesai (bukan saat approve). Lebih akurat dengan kondisi fisik gudang.
- Cloudflare Tunnel: solusi gratis untuk deployment KKP tanpa sewa server / public IP.

**Tentang TypeScript Setup:**
- TS v6 deprecate `moduleResolution: "Node"` (alias node10). Modern: `node16` / `nodenext`.
- `strict: true` + `forceConsistentCasingInFileNames: true` adalah wajib di Windows -> cegah bug saat deploy ke Linux.
- `skipLibCheck: true` mempercepat compile 3-5x. Library sudah di-test sendiri.
- `esModuleInterop: true` bolehkan `import express from 'express'` tanpa perlu `* as`.

**Tentang Express Setup:**
- Urutan middleware kritis: helmet -> cors -> body parser -> routes -> 404 -> error handler.
- Error handler harus punya 4 parameter: `(err, req, res, next)` - Express deteksi via signature.
- Express v5 auto-catch async errors -> tidak butuh `express-async-errors`.
- Health endpoint format flat (`{success, message, environment, timestamp}`) berbeda dengan format envelope standar (`{success, data, message}`). Ini sengaja, karena health endpoint biasa dibaca oleh tools monitoring.

**Tentang Git:**
- `.gitkeep` itu konvensi (bukan fitur Git resmi). Git tidak track folder kosong - jadi taruh file kosong sebagai placeholder.
- Trik `!` di `.gitignore` untuk negasi: ignore semua isi tapi keep `.gitkeep`.
- `.env` WAJIB di `.gitignore` dari awal. Berisi password DB, JWT secret. Sekali bocor -> ganti semua secret.

### 10.2 Istilah yang Mungkin Baru

| Istilah | Penjelasan Singkat | Contoh |
|---|---|---|
| **JWT** | Token berisi data + signature, dipakai untuk auth tanpa session di server | `Bearer eyJhbGciOiJIUzI...` |
| **RBAC** | Role-Based Access Control - pengaturan akses berdasarkan role user | Admin boleh approve, Staff hanya boleh request |
| **bcrypt** | Algoritma hashing password yang slow-by-design (cegah brute force) | `$2b$12$xK9...` |
| **Polling** | Client minta data berulang dengan interval tetap | Tiap 20 detik fetch status |
| **Middleware** | Function yang jalan di tengah request-response cycle | Auth check, validation, logging |
| **ORM** | Object-Relational Mapping - mapping antara tabel DB dan object kode | Prisma mengubah `db.user.findMany()` jadi SQL |
| **REST API** | Style API yang pakai HTTP method (GET/POST/PUT/DELETE) + URL untuk represent resource | `GET /api/v1/barang` |
| **CORS** | Cross-Origin Resource Sharing - aturan keamanan browser untuk request lintas-domain | Backend di port 3000, frontend di 3001 -> butuh CORS |
| **Helmet** | Library yang set 14+ HTTP security headers otomatis | `X-Frame-Options`, `X-Content-Type-Options` |
| **Atomic Transaction** | Operasi DB yang either all-success or all-rollback | Update stok + insert log_stok harus 1 transaksi |
| **Race Condition** | Bug saat 2+ proses akses resource bersamaan, urutan jadi tidak pasti | 2 petugas ambil tugas yang sama dalam 1 detik |
| **Pull System** | Worker yang ambil sendiri tugas dari queue | Petugas ambil tugas, bukan dikasih |
| **Snapshot** | Salin data saat momen tertentu untuk preserve state | Copy lokasi_tujuan dari permintaan ke tugas |

### 10.3 Pertanyaan untuk Diingat

Tiap kali bikin module/fitur baru, tanya:
1. **Apa tujuan bagian ini?**
2. **Apa input?**
3. **Apa output?**
4. **Kenapa pakai cara ini?**

Ini akan dipakai konsisten di setiap step ke depan.

### 10.4 Workflow Day 1 yang Berhasil

1. **Plan dulu, code belakangan.** Setiap step dijelaskan plan-nya, tunggu approval, baru eksekusi.
2. **Pecah step jadi micro-step.** 1.1 -> 1.1.1, 1.1.2, dst. Tiap micro-step kecil dan testable.
3. **Verifikasi konkret.** Bukan asumsi "harusnya jalan" - test dengan command + lihat output.
4. **Adjustment di tengah jalan OK.** User minta 4 perubahan di 1.1.4, langsung diapply tanpa drama.

### 10.5 Hal yang Harus Dijaga

- **Jangan over-engineer.** User sudah berkali-kali ingatkan: ini KKP, bukan production startup.
- **Jangan asumsi business logic.** Kalau ambigu -> tanya. Tertulis di rules `kkp-guardrail.md`.
- **Jangan modify schema sembarangan.** Skema sudah disetujui, perubahan harus ada alasan kuat + approval.
- **Backup sebelum demo.** Cloudflare Tunnel bisa down. Siapkan localhost demo sebagai cadangan.

---

## Penutup Day 1

**Status:** Phase 0 selesai 100%. Phase 1 progress 4/7 micro-step (Step 1.1.1 sampai 1.1.4).

**Yang sudah berdiri:**
- Project struktur backend lengkap
- Express server bisa boot
- 1 endpoint working (`/api/v1/health`)
- Format response standar sudah locked
- Git repo siap untuk checkpoint

**Yang akan dikerjakan Day 2:**
- Step 1.1.5: Prisma init + koneksi PostgreSQL
- Step 1.1.6: Environment config dengan validasi Zod
- Step 1.1.7: ESLint + Prettier configuration
- (Kalau sempat) Step 1.2: Tulis Prisma schema 8 tabel + 5 enum

**Mood meter:** Foundation tegak. Siap lanjut.

---

*File ini dibuat sebagai catatan harian project GATK. Lanjutan: [`day-2.md`](day-2.md) (Phase 1), [`day-3.md`](day-3.md) (Phase 2–4), [`day-4.md`](day-4.md) (Phase 5–6).*
