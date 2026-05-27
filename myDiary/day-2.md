# Day 2 - GATK Project Log

**Tanggal:** Senin, 25 Mei 2026 (lanjut sampai Selasa dini hari 26 Mei)
**Project:** GATK (Sistem Informasi Gudang Alat Tulis Kantor)
**Sesi:** ~20:43 WIB - 00:14 WIB (Selasa dini hari)
**Phase yang Dikerjakan:** Phase 1 - Step 1.2 (Database Foundation) + Step 1.3.1-1.3.2 (Seed prep)

---

## Daftar Isi

1. Konteks & Tujuan Hari Ini
2. Step 1.2 - Database Foundation (Prisma Schema + Migration)
3. Locked Change Mid-Stride
4. Step 1.3 - Seed Data + Auth Foundation Prep (Sebagian)
5. File yang Dibuat / Dimodifikasi
6. Verifikasi & Testing
7. Kesalahan, Kesulitan & Perbaikan
8. Keputusan Penting Hari Ini (Locked Decisions)
9. Yang Belum Dikerjakan & Rencana Day 3
10. Materi yang Dipelajari Hari Ini (Mentor Note)

---

## 1. Konteks & Tujuan Hari Ini

### 1.1 Status di Awal Sesi

Dari hasil Day 1, fondasi backend sudah tegak (Step 1.1.1 sampai 1.1.7):
- Backend init + dependencies (Express, Prisma, Zod, dll)
- Folder structure rapi
- Express skeleton + health endpoint
- Prisma init + koneksi PostgreSQL aktif (`gatk_dev`)
- Env validation pakai Zod
- ESLint + Prettier zero error

**Yang belum ada:** Prisma schema (8 tabel + 5 enum) — Step 1.2.

### 1.2 Target Day 2

- Mulai dari Step 1.2 (Prisma Schema Design)
- Lalu lanjut Step 1.3 (Seed Data) kalau waktu sempat
- Tetap pakai pendekatan mentor: plan dulu, code belakangan, pecah ke micro-step, verifikasi konkret

### 1.3 Hasil Akhir (Spoiler)

- ✅ Step 1.2 selesai 100% (schema design + tulis + format + validate + migrate ke DB)
- ✅ Step 1.3.1 selesai (install bcrypt)
- ✅ Step 1.3.2 selesai (password utility)
- ⏸️ Step 1.3.3 - 1.3.5 (seed.js + run seed) → tunda ke Day 3

---

## 2. Step 1.2 - Database Foundation

### 2.1 Step 1.2.1 - Review & Propose Schema Design

**Waktu eksekusi:** ~25 menit (analisis + diskusi)

**Yang Dilakukan:**

1. Re-baca `docs/spek-database.md` (8 tabel asli)
2. Cross-check dengan locked decisions dari `day-1.md` (must_change_password, lokasi_tujuan, pull system, dll)
3. Cek `docs/indikator-kelulusan.md` untuk pastikan compliance KKP
4. Identifikasi 4 deviasi yang perlu di-lock:
   - PK naming (id_user vs id)
   - FK naming (peminta_id vs pemintaId)
   - Rename JenisLogStok.APPROVE → DISTRIBUSI
   - Divisi sebagai String vs enum DB

**4 Keputusan Lock (Q1-Q4):**

| ID | Topik | Pilihan |
|---|---|---|
| A | Tipe ID | `String @id @default(cuid())` |
| B | Naming convention | Clean Prisma (`id`, `userId`) + `@map` ke snake_case di DB |
| C | Rename enum APPROVE | YA → DISTRIBUSI (sesuai logic stok berkurang di selesai antar) |
| D | Divisi field | String biasa, validasi di API layer pakai zod enum |

Catatan: keputusan C nanti dibatalkan di tengah jalan karena lock change baru (lihat Section 3).

---

### 2.2 Step 1.2.2 - Tulis `schema.prisma` (3 Part)

**Waktu eksekusi:** ~70 menit (3 part, masing-masing tunggu approval)

#### Part 1 - Header + 5 Enums + 2 Master Model

File baru: `backend/prisma/schema.prisma` (initial 137 baris)

Isi Part 1:
- `generator client` + `datasource db` (PostgreSQL via DATABASE_URL)
- 5 Enum:
  - `Role` (STAFF, ADMIN, PETUGAS)
  - `StatusAkun` (BELUM_VERIFIKASI, AKTIF, DITOLAK)
  - `StatusAdmin` (MENUNGGU_ADMIN, DISETUJUI_ADMIN, DITOLAK_ADMIN, SELESAI)
  - `StatusTugas` (MENUNGGU, DIAMBIL, SEDANG_DIANTAR, SELESAI)
  - `JenisLogStok` (DISTRIBUSI, RESTOCK, PENYESUAIAN) — nanti diubah
- 2 Master model:
  - `User` (11 field + 7 back-relations)
  - `Barang` (9 field + 3 back-relations)

**Penemuan penting di Part 1:** Karena `Permintaan` punya 3 FK ke `User` (peminta, approver, assignedAdmin), back-relation di model `User` wajib pakai nama eksplisit:

```prisma
permintaanDibuat    Permintaan[] @relation("PermintaanPeminta")
permintaanDisetujui Permintaan[] @relation("PermintaanApprover")
permintaanDikunci   Permintaan[] @relation("PermintaanAssignee")
```

Tanpa nama relation, Prisma bingung mana yang link ke mana → schema validation gagal.

#### Part 2 - 3 Model Workflow

File grows ke 237 baris.

Isi Part 2:
- `Permintaan` (11 field + 3 FK ke User dengan named relation + 2 child relation + 2 compound index)
- `PermintaanItem` (5 field, immutable, onDelete: Cascade ke Permintaan, onDelete: Restrict ke Barang)
- `TugasPetugas` (8 field, permintaanId UNIQUE → 1:1, petugasId NULLABLE → pull system)

**Risk audit sebelum coding Part 2:**

| # | Risiko | Mitigasi |
|---|---|---|
| 1 | `bukti_foto_url` di tugas_petugas (KKP doc mismatch) | SKIP untuk sekarang, tambah nanti via migration kalau perlu |
| 2 | Pull system race condition | Schema sudah support (petugasId nullable). Handle di service layer pakai atomic UPDATE |
| 3 | Admin lock tanpa timeout | Schema clean, handle di service layer |
| 4 | Cascade delete PermintaanItem | Aman karena cancel hanya di MENUNGGU_ADMIN |
| 5 | Performance query | Tambah 4 compound index proactively |

**Index strategy:**
- `permintaan`: `[statusAdmin, createdAt]` (admin queue) + `[pemintaId, createdAt]` (staff history)
- `permintaan_item`: `[permintaanId]` (detail page)
- `tugas_petugas`: `[statusTugas, createdAt]` (available tasks) + `[petugasId, statusTugas]` (my tasks)

#### Part 3 - 3 Model Audit & Aux

File final 325 baris (sebelum format) → 288 baris (setelah `prisma format`).

Isi Part 3:
- `StokMasuk` (7 field, immutable audit, no updatedAt, Restrict ke Barang & User)
- `LogStok` (7 field, signed integer perubahan, poly-reference referensi_id, Restrict)
- `DeviceToken` (5 field, Cascade dari User)

**Penemuan minor di Part 3:** Spek-database.md tulis `devices_tokens` (huruf 's' setelah device), tapi `day-1.md` pakai `device_tokens`. Pilih `device_tokens` (konvensi Inggris singular-plural). Catat sebagai deviasi minor untuk dokumentasi KKP.

---

### 2.3 Step 1.2.3 - Format + Validate

**Waktu eksekusi:** ~3 menit

```powershell
npx prisma format
# Output: Formatted prisma\schema.prisma in 24ms 🚀
# Exit code: 0

npx prisma validate
# Output: The schema at prisma\schema.prisma is valid 🚀
# Exit code: 0
```

Hasil: **zero error, zero warning blocking.**

**Catatan minor:** Prisma CLI minta upgrade dari 6.19.3 ke 7.8.0 (major version). User decide stay di 6.19.3 — schema valid, semua jalan. Update di Phase deployment nanti kalau benar-benar perlu.

---

### 2.4 Step 1.2.4 - Migrate ke PostgreSQL

**Waktu eksekusi:** ~10 menit (termasuk troubleshoot EPERM)

```powershell
npx prisma migrate dev --name init
```

**Output sukses (Bagian DB):**
```
Datasource "db": PostgreSQL database "gatk_dev", schema "public" at "localhost:5432"

Applying migration `20260525152536_init`

The following migration(s) have been created and applied from new schema changes:

prisma\migrations/
  └─ 20260525152536_init/
    └─ migration.sql

Your database is now in sync with your schema.
```

**Output ERROR (di langkah generate client):**
```
EPERM: operation not permitted, rename
'D:\GATK\backend\node_modules\.prisma\client\query_engine-windows.dll.node.tmp164'
-> 'D:\GATK\backend\node_modules\.prisma\client\query_engine-windows.dll.node'
```

Migration sendiri **sukses applied** ke DB, tapi `prisma generate` (auto-run setelah migrate) gagal di langkah rename DLL native. Penyebab: Windows Defender realtime scan lock file DLL baru.

**Solusi (lihat Section 7 lebih lengkap):**
1. Hapus 2 file `.tmp` leftover
2. Rename DLL lama (`query_engine-windows.dll.node` → `.OLD`)
3. Re-run `npx prisma generate` → sukses dalam 93ms

**Verifikasi final:**
```powershell
npx prisma migrate status
# Output: Database schema is up to date! ✅
```

**Folder migration yang terbentuk:**
```
backend/prisma/migrations/
├── migration_lock.toml             (4 baris, marker: provider = postgresql)
└── 20260525152536_init/
    └── migration.sql               (211 baris)
```

**Isi `migration.sql` (ringkas):**
- 5 `CREATE TYPE` (untuk 5 enum)
- 8 `CREATE TABLE` (untuk 8 model)
- 5 `CREATE UNIQUE INDEX` (email, kode_barang, kode_permintaan, tugas_petugas.permintaan_id, device_tokens.token)
- 8 `CREATE INDEX` (compound index)
- 12 `ALTER TABLE ADD CONSTRAINT FOREIGN KEY`

Semua snake_case di DB (lewat @map), match spec LRS asli.

---

### 2.5 Step 1.2.5 - Skip Prisma Studio Verification

User decide skip Studio karena `prisma migrate status` sudah confirm "up to date". Save ~5 menit.

---

## 3. Locked Change Mid-Stride

### 3.1 Konteks

Di tengah Step 1.2.2 (setelah Part 2), user lock perubahan logic baru:

> **Stok barang dikurangi saat admin approve, BUKAN saat tugas distribusi selesai.**

### 3.2 Implikasi

| Aspek | Sebelum | Sesudah |
|---|---|---|
| Stok berkurang di | Tugas SELESAI antar | Admin APPROVE permintaan |
| Approve flow | Simpel (cuma update status) | Atomic 5-step transaction (validate stok → kurangi stok → log_stok → update permintaan → create tugas) |
| Tugas SELESAI | Kompleks (update + deduct + log) | Simpel (cuma mark delivery done) |
| Enum `JenisLogStok` | `DISTRIBUSI, RESTOCK, PENYESUAIAN` | `PERMINTAAN_DISETUJUI, RESTOCK, PENYESUAIAN` |

### 3.3 File Update

3 StrReplace di `schema.prisma`:

1. Enum `JenisLogStok`:
   - `DISTRIBUSI` → `PERMINTAAN_DISETUJUI`
   - Comment update jelaskan referensi_id per jenis

2. Comment model `Permintaan`:
   - Tambah blok `CATATAN STOK` dengan 5-step approve flow

3. Comment model `TugasPetugas`:
   - Tambah label `PURE DELIVERY TRACKING`
   - Klarifikasi tugas TIDAK ubah stok lagi

### 3.4 Pelajaran

Locked decision boleh berubah di tengah jalan SELAMA:
- Belum ter-deploy / belum jadi migration di DB
- Belum di-lock final dengan stakeholder eksternal
- Ada alasan kuat (consistency, real-world workflow, dll)

Schema struktural tidak berubah (kolom, FK, index sama) — yang berubah cuma semantik enum + dokumentasi. Tidak perlu re-migrate.

---

## 4. Step 1.3 - Seed Data + Auth Foundation Prep (Sebagian)

### 4.1 Step 1.3.0 - Plan Approval (5 Pertanyaan Arsitektur)

User approve scope NARROWED dari plan awal:

**Yang IN scope:**
- Install bcrypt
- Password utility (hash + compare)
- prisma seed.js
- package.json prisma seed config
- Run seed + verifikasi DB

**Yang OUT scope (untuk Phase 2):**
- JWT prep
- Register / login endpoints
- Auth middleware
- Refresh token logic

**5 Keputusan Arsitektur:**

| ID | Topik | Pilihan User |
|---|---|---|
| Q1 | bcrypt vs bcryptjs | **bcrypt** (native, faster) |
| Q2 | Cost factor | **10** (OWASP minimum, ~60ms per hash) |
| Q3 | Seed scope | **3 user + 5 barang** |
| Q4 | Status akun seeded | **AKTIF** (skip verification untuk dev) |
| Q5 | Password seeded | **Predictable** (Admin123! dll, dev-only) |

---

### 4.2 Step 1.3.1 - Install bcrypt

**Waktu eksekusi:** ~5 menit

```powershell
npm install bcrypt
```

**Output:**
```
added 3 packages, and audited 203 packages in 1s
57 packages are looking for funding
found 0 vulnerabilities
```

**Hasil:**
- `bcrypt@6.0.0` ter-install
- 0 vulnerability
- No native compile (prebuilt binary untuk Node 22 + Windows x64 work)
- Install time: ~1 detik

**Smoke test (sebelum buat utility):**

```js
import bcrypt from 'bcrypt';
const h = bcrypt.hashSync('test123', 10);
// h = '$2b$10$vn34gVB1cZ8OCbdTrjPRaex8hyYGZsIH/td1gfjbrAHPvWjCbFQdC'
bcrypt.compareSync('test123', h); // true
bcrypt.compareSync('wrong', h);   // false
```

Hash prefix `$2b$10$` confirm cost factor 10 (sesuai Q2).

---

### 4.3 Step 1.3.2 - Password Utility

**Waktu eksekusi:** ~15 menit

File baru: `backend/src/utils/password.js` (66 baris)

**3 Named Exports:**

```js
export const BCRYPT_COST = 10;
export async function hashPassword(plain) { ... }
export async function comparePassword(plain, hash) { ... }
```

**Design pattern penting:**

| Function | Error Handling | Filosofi |
|---|---|---|
| `hashPassword` | `throw TypeError` kalau input invalid | **Fail-loud** — developer harus tahu salah pakai |
| `comparePassword` | `return false` kalau input invalid | **Fail-safe** — auth tetap aman walaupun ada bug caller |

**Kenapa async, bukan sync?**
- `bcrypt.hashSync()` blokir event loop ~60ms (cost 10)
- Versi async pakai libuv thread pool → non-blocking
- REST API best practice: SELALU async untuk bcrypt

**Smoke test (lewat file temp `__smoke-test-password.js`):**

```
BCRYPT_COST = 10                                          ✅
hash       = $2b$10$nSw6hTzsEm/JDh0N7EZu0O72hWf3...
hash.length= 60 (expected: 60)                            ✅
hash prefix= $2b$10$ (expected: $2b$10$)                  ✅
compare correct = true                                    ✅
compare wrong   = false                                   ✅
empty string -> throw TypeError                           ✅
compare with null hash = false                            ✅
```

Setelah verify, file smoke test dihapus.

---

## 5. File yang Dibuat / Dimodifikasi

### 5.1 File Baru di Day 2

| Path | Deskripsi | Step | Baris |
|---|---|---|---|
| `backend/prisma/schema.prisma` | Prisma schema lengkap (8 model + 5 enum) | 1.2.2 | 325 |
| `backend/prisma/migrations/migration_lock.toml` | Migration provider marker | 1.2.4 | 4 |
| `backend/prisma/migrations/20260525152536_init/migration.sql` | SQL DDL untuk semua tabel | 1.2.4 | 211 |
| `backend/src/utils/password.js` | Password hashing utility (bcrypt) | 1.3.2 | 66 |
| `myDiary/day-2.md` | File ini | akhir hari | - |

### 5.2 File yang Dimodifikasi

| Path | Perubahan | Step |
|---|---|---|
| `backend/package.json` | Tambah dep `"bcrypt": "^6.0.0"` | 1.3.1 |
| `backend/package-lock.json` | Update untuk 3 paket baru | 1.3.1 |

### 5.3 File / Folder Lain yang Berubah (Auto-generated)

| Path | Sumber |
|---|---|
| `backend/node_modules/.prisma/client/` | `prisma generate` (8 tabel) |
| `backend/node_modules/@prisma/client/` | `prisma generate` |
| `backend/node_modules/bcrypt/` | `npm install bcrypt` |

---

## 6. Verifikasi & Testing

### 6.1 Schema Validation

```
npx prisma format     -> Formatted in 24ms ✅
npx prisma validate   -> Schema is valid ✅
```

### 6.2 Migration Status

```
npx prisma migrate status
> 1 migration found in prisma/migrations
> Database schema is up to date! ✅
```

### 6.3 DB Schema (Verifikasi via migration.sql)

- ✅ 5 ENUM type ter-create di PostgreSQL
- ✅ 8 TABLE ter-create dengan kolom snake_case match LRS
- ✅ 5 UNIQUE INDEX (email, kode_barang, kode_permintaan, tugas_petugas.permintaan_id, device_tokens.token)
- ✅ 8 compound INDEX untuk query optimization
- ✅ 12 FK constraint dengan cascade behavior:
  - 3 `Cascade`: PermintaanItem→Permintaan, TugasPetugas→Permintaan, DeviceToken→User
  - 6 `Restrict`: stok_masuk/log_stok → barang & admin, permintaan_item → barang, permintaan.peminta_id
  - 3 `SetNull` (default untuk nullable FK): permintaan.approved_by, permintaan.assigned_admin_id, tugas_petugas.petugas_id

### 6.4 bcrypt Smoke Test

7 test case semua pass (lihat Section 4.3).

### 6.5 ESLint + Node Syntax Check

```
node --check src/utils/password.js  -> exit 0 ✅
npx eslint src/utils/password.js    -> exit 0 ✅
ReadLints                            -> No linter errors ✅
```

---

## 7. Kesalahan, Kesulitan & Perbaikan

### 7.1 EPERM Error di `prisma generate` (Windows)

**Gejala:**
```
EPERM: operation not permitted, rename
'D:\GATK\backend\node_modules\.prisma\client\query_engine-windows.dll.node.tmp164'
-> 'D:\GATK\backend\node_modules\.prisma\client\query_engine-windows.dll.node'
```

**Penyebab:**
Windows Defender realtime scan lock file DLL baru saat Prisma coba rename dari `.tmp` ke `.dll.node`. Issue umum di Windows + Prisma + native binary.

**Trial yang gagal:**
1. Re-run `prisma generate` → EPERM lagi (file masih kelock)
2. Cek `tasklist /FI "IMAGENAME eq node.exe"` → 12 node.exe (Cursor IDE extensions), tidak bisa identify exact culprit

**Solusi yang berhasil:**
```powershell
# 1. Hapus file tmp leftover
Delete-Item node_modules\.prisma\client\query_engine-windows.dll.node.tmp15796
Delete-Item node_modules\.prisma\client\query_engine-windows.dll.node.tmp164

# 2. Rename DLL lama (bukan delete - delete kemungkinan juga ke-lock)
Rename-Item node_modules\.prisma\client\query_engine-windows.dll.node \
  -NewName query_engine-windows.dll.node.OLD

# 3. Re-run generate (sekarang sukses karena target file tidak ada)
npx prisma generate
> Generated Prisma Client (v6.19.3) in 93ms ✅
```

**Side effect:**
- File `.OLD` (21 MB) tetap ada karena ke-lock antivirus → tidak bisa di-delete via tool
- Harmless, bisa di-delete manual nanti via Task Manager (close all Node) atau reboot

**Pelajaran:**
- Di Windows, `prisma generate` SERING kena EPERM karena Defender lock DLL baru
- Solusi konsisten: cleanup tmp + rename old DLL + retry
- Optional improvement: exclude `node_modules/.prisma/` dari Defender realtime scan (advanced)

### 7.2 Versi Prisma Tidak Match Documentation

**Gejala:**
- `day-1.md §5.1` tulis Prisma versi `^7.8.0`
- Realitanya `package.json` punya `^6.19.3`
- `npx prisma -v` confirm 6.19.3

**Penyebab:**
Day-1.md catat angka `7.8.0` yang sebenarnya muncul di notice "Update available 6.19.3 → 7.8.0" — bukan versi yang ter-install. Salah baca / salah catat.

**Solusi:**
- Stay di Prisma 6.19.3 (schema + migration semua sukses)
- 7.8.0 adalah MAJOR version upgrade dengan breaking changes
- Update jangan dilakukan saat di tengah project
- Day-1.md perlu di-correct (TODO Day 3)

### 7.3 Decision Reversal: `JenisLogStok.DISTRIBUSI` → `PERMINTAAN_DISETUJUI`

**Gejala:**
Di Part 2, sudah lock enum value `DISTRIBUSI`. Tapi di tengah Step 1.3 (sebelum migrate), user lock change baru: stok berkurang di approve (bukan di selesai antar).

**Penyebab:**
Real-world business logic re-evaluation. "Deduct at approve" lebih konservatif untuk inventori (cegah over-approval saat 2 admin approve barang sama bersamaan).

**Solusi:**
- Revert enum value ke `PERMINTAAN_DISETUJUI` (nama spek LRS asli, semantik baru match logic baru)
- Update comment di model `Permintaan` (tambah CATATAN STOK 5-step transaction)
- Update comment di model `TugasPetugas` (tambah label "PURE DELIVERY TRACKING")
- Tidak perlu struktur kolom berubah → tidak perlu re-migrate

**Pelajaran:**
- Locked decision BOLEH berubah selama belum deploy / belum di-lock final dengan stakeholder
- Pastikan dokumentasi (comment, day-N.md) ikut update
- Trade-off "deduct at approve" vs "deduct at complete" adalah keputusan bisnis nyata di sistem inventori

---

## 8. Keputusan Penting Hari Ini (Locked Decisions)

### 8.1 Schema Design (Step 1.2.1)

| ID | Topik | Pilihan |
|---|---|---|
| A | Tipe PK | `String @id @default(cuid())` |
| B | Naming | Clean Prisma (camelCase) + `@map` ke snake_case di DB |
| C | Enum naming | Rename → DISTRIBUSI (lalu revert ke PERMINTAAN_DISETUJUI di lock change) |
| D | Divisi | String biasa (validasi API) |

### 8.2 Schema Detail (Step 1.2.2)

- `must_change_password` ditambah di `User` (default false)
- `lokasi_tujuan` DIHAPUS dari `Permintaan` (hanya di `TugasPetugas`)
- `tugas_petugas.permintaan_id` UNIQUE (1:1)
- `tugas_petugas.petugas_id` NULLABLE (pull system)
- `bukti_foto_url` SKIP untuk sekarang (tambah nanti via migration kalau perlu)
- 4 compound index ditambah proactively
- `permintaan_item` cascade dari Permintaan, restrict ke Barang
- `device_tokens` (bukan `devices_tokens` per spek) → deviasi minor, dokumentasi

### 8.3 Locked Change (di Tengah Step 1.2.2)

- Stok berkurang di **APPROVE permintaan** (bukan di selesai tugas)
- Approve flow = 1 atomic transaction 5 langkah
- Tugas SELESAI = pure delivery tracking (no stock impact)
- `JenisLogStok.DISTRIBUSI` → `PERMINTAAN_DISETUJUI`

### 8.4 Tools & Version (Step 1.2.3)

- Prisma stay di 6.19.3 (jangan upgrade ke 7.x dulu)
- Migration name: `init`

### 8.5 Seed & Auth Prep (Step 1.3.0)

| ID | Topik | Pilihan |
|---|---|---|
| Q1 | bcrypt vs bcryptjs | bcrypt (native) |
| Q2 | Cost factor | 10 (OWASP min) |
| Q3 | Seed scope | 3 user + 5 barang |
| Q4 | Status akun seeded | AKTIF |
| Q5 | Password seeded | Predictable (Admin123! dll) |

Scope di-NARROWED: no JWT prep, no register/login. Full auth di Phase 2 supaya tidak refactor dua kali.

---

## 9. Yang Belum Dikerjakan & Rencana Day 3

### 9.1 Sisa Step 1.3

| Step | Nama | Estimasi |
|---|---|---|
| 1.3.3 | Buat `prisma/seed.js` (3 user + 5 barang via upsert) | ~25 menit |
| 1.3.4 | Konfigurasi `package.json` → `prisma.seed` command (ESM-aware) | ~5 menit |
| 1.3.5 | Run `npx prisma db seed` + verify via query SQL | ~10 menit |

### 9.2 Setelah Step 1.3 Selesai (Closing Phase 1)

- Update `day-1.md` (correct Prisma version)
- Final review struktur backend foundation
- Git commit "feat(seed): add initial users and items seed data"
- Close Phase 1

### 9.3 Phase 2 (Auth & RBAC)

Setelah Phase 1 selesai, masuk Phase 2:
- `POST /auth/register` (staff register, status BELUM_VERIFIKASI)
- `POST /auth/login` (return JWT access + refresh)
- `POST /auth/refresh` (refresh token rotation)
- `POST /auth/logout`
- `GET /auth/me` (current user profile)
- `PATCH /auth/change-password`
- `POST /auth/forgot-password` (admin-assisted reset)
- Middleware `requireAuth` (verify JWT)
- Middleware `requireRole(...roles)` (RBAC)
- Middleware `requireChangePassword` (force change kalau must_change_password=true)
- Rate limiting di login/register
- Install `jsonwebtoken` dep
- Estimasi: 1-2 hari

---

## 10. Materi yang Dipelajari Hari Ini (Mentor Note)

### 10.1 Prisma Schema (Mendalam)

**Komponen utama `schema.prisma`:**

```prisma
generator client { ... }     // Beritahu Prisma: generate Client JS
datasource db { ... }         // Konfigurasi koneksi DB
enum NamaEnum { ... }         // Type enum di DB
model NamaModel { ... }       // Tabel
```

**Atribut field penting:**

| Atribut | Tujuan | Contoh |
|---|---|---|
| `@id` | Mark sebagai primary key | `id String @id` |
| `@default(cuid())` | Auto-generate id saat insert | `id String @default(cuid())` |
| `@default(now())` | Timestamp current saat insert | `createdAt DateTime @default(now())` |
| `@updatedAt` | Auto-update timestamp tiap row diubah | `updatedAt DateTime @updatedAt` |
| `@unique` | Bikin unique index, error kalau duplicate | `email String @unique` |
| `@map("nama_kolom")` | Map field Prisma ke nama kolom DB | `passwordHash String @map("password_hash")` |
| `@@map("nama_tabel")` | Map model ke nama tabel DB | `@@map("users")` |
| `@@index([col1, col2])` | Bikin compound index | `@@index([statusAdmin, createdAt])` |

**Tipe nullable:** Tambah `?` setelah tipe.

```prisma
deskripsi String?    // optional field
approvedBy String?   // FK nullable (belum di-approve admin)
```

**Tipe default per type Prisma vs PostgreSQL:**

| Prisma | PostgreSQL | Catatan |
|---|---|---|
| `String` | `TEXT` (default) atau `VARCHAR(N)` (kalau pakai `@db.VarChar(N)`) | |
| `Int` | `INTEGER` | |
| `Boolean` | `BOOLEAN` | |
| `DateTime` | `TIMESTAMP(3)` (millisecond precision) | |
| Enum custom | `CREATE TYPE ... AS ENUM` | Aman type checked di DB |

### 10.2 Relasi di Prisma

**1:N (one-to-many):**

```prisma
model User {
  id          String       @id
  permintaan  Permintaan[]    // back-relation, virtual array (tidak buat kolom)
}

model Permintaan {
  id        String  @id
  pemintaId String  @map("peminta_id")
  peminta   User    @relation(fields: [pemintaId], references: [id])  // forward
}
```

**1:1 (one-to-one):**

```prisma
model Permintaan {
  id    String        @id
  tugas TugasPetugas?    // optional 1:1
}

model TugasPetugas {
  permintaanId String     @unique     // UNIQUE constraint enforces 1:1
  permintaan   Permintaan @relation(fields: [permintaanId], references: [id])
}
```

**Multiple FK ke model yang sama (3 FK dari Permintaan ke User):**

```prisma
model User {
  permintaanDibuat    Permintaan[] @relation("PermintaanPeminta")
  permintaanDisetujui Permintaan[] @relation("PermintaanApprover")
  permintaanDikunci   Permintaan[] @relation("PermintaanAssignee")
}

model Permintaan {
  peminta       User  @relation("PermintaanPeminta",  fields: [pemintaId],       references: [id])
  approver      User? @relation("PermintaanApprover", fields: [approvedBy],      references: [id])
  assignedAdmin User? @relation("PermintaanAssignee", fields: [assignedAdminId], references: [id])
}
```

WAJIB pakai nama relation kalau ada >1 relasi ke model yang sama.

### 10.3 Cascade Behavior

| Behavior | Efek | Use case |
|---|---|---|
| `Cascade` | Hapus parent → child ikut hilang | PermintaanItem → Permintaan (kalau permintaan di-cancel, item ikut) |
| `Restrict` | DB tolak hapus parent kalau masih ada child | Barang → PermintaanItem (cegah hapus barang yg pernah direquest) |
| `SetNull` | Hapus parent → field FK di child jadi null | (Default Prisma untuk nullable FK) |
| `NoAction` | DB default, mirip Restrict tapi check di end of transaction | jarang dipakai |

**Default Prisma:**
- FK required → `Restrict` (cegah orphan)
- FK nullable → `SetNull` (loose linkage)

Untuk audit log, **selalu override ke `Restrict`** supaya audit trail tetap valid (no dangling FK).

### 10.4 Poly-Reference Pattern

Saat 1 kolom rujuk ke tabel berbeda tergantung kondisi:

```prisma
model LogStok {
  jenis       JenisLogStok    // enum
  referensiId String?         // BUKAN FK
  //
  // referensiId interpretation per jenis:
  //   jenis=PERMINTAAN_DISETUJUI -> permintaan.id
  //   jenis=RESTOCK              -> stok_masuk.id
  //   jenis=PENYESUAIAN          -> null atau custom id
}
```

Trade-off:
- (+) Fleksibel, 1 audit table untuk semua perubahan stok
- (-) Kehilangan referential integrity di DB level
- Kompensasi: enforce konsistensi di service layer (validasi referensiId valid sesuai jenis saat insert)

### 10.5 Migration & Prisma Lifecycle

```
schema.prisma  --(prisma format)-->  schema.prisma (formatted)
                --(prisma validate)-> "schema is valid"
                --(prisma migrate dev --name X)-->
                   1. generate migration.sql di prisma/migrations/<timestamp>_X/
                   2. apply SQL ke DB
                   3. update _prisma_migrations table (track applied migrations)
                   4. auto-run prisma generate (update Prisma Client)
```

**File output:**
- `prisma/migrations/<timestamp>_<name>/migration.sql` (SQL DDL)
- `prisma/migrations/migration_lock.toml` (provider marker)

**Status check:** `npx prisma migrate status`

**Rollback (kalau gagal di tengah):** `npx prisma migrate reset` (DROP semua tabel + re-apply semua migration dari awal — destructive untuk data!)

### 10.6 bcrypt Anatomy

Format hash bcrypt:
```
$2b$10$nSw6hTzsEm/JDh0N7EZu0O72hWf3n6KSOQLEnvC/1CbpOAIESl3g.
 │   │  └─────── salt 22 char ──┘└──── hash 31 char ─────┘
 │   └─ cost factor (2^N iterations)
 └─ bcrypt version (2b = current modern)
```

**Sifat penting:**

| Sifat | Penjelasan |
|---|---|
| Deterministic? | TIDAK. Salt random per hash. Hash beda walaupun password sama. |
| Reversible? | TIDAK. One-way function. |
| Includes salt? | YA. Salt + hash + cost factor tersimpan di 1 string. |
| Constant-time compare? | YA. `bcrypt.compare()` tidak bocor info via timing. |

**Cost factor formula:**
- Cost N → 2^N iterasi
- Cost 10 → 2^10 = 1024 iterasi → ~60ms
- Cost 12 → 2^12 = 4096 iterasi → ~250ms
- Cost 14 → 2^14 = 16384 iterasi → ~1000ms

Tiap +1 ke cost factor → **2x lebih lambat** (defensive against Moore's Law).

### 10.7 Async vs Sync di Library Native (Critical untuk REST API)

| Versi | Behavior | Saat dipakai |
|---|---|---|
| `bcrypt.hashSync()` | Block event loop ~60ms | ❌ Jangan di REST API. Request lain ke-block. |
| `bcrypt.hash()` (async) | Pakai libuv thread pool, non-blocking | ✅ Selalu pakai versi ini. |

**Mental model libuv thread pool:**

```
Main thread (event loop): handle 1000 req/s ringan
       |
       v jika butuh CPU-intensive (bcrypt, fs, crypto)
[Thread Pool - 4 worker threads]
   ├─ Worker 1: hashing password A
   ├─ Worker 2: hashing password B
   ├─ Worker 3: reading file
   └─ Worker 4: idle
       |
       v selesai
Main thread: trigger callback (lewat promise.resolve)
```

Tanpa async: 1 hashing blokir SEMUA request lain selama 60ms.
Dengan async: hashing pindah ke worker, main thread tetap layani request lain.

### 10.8 Fail-Loud vs Fail-Safe

Pattern penanganan error berbeda untuk situasi berbeda:

| Pattern | Saat dipakai | Contoh |
|---|---|---|
| **Fail-Loud** (throw error) | Developer harus tahu salah pakai. Bug akan nyembunyi kalau quiet. | `hashPassword("")` → throw TypeError |
| **Fail-Safe** (return default safe) | Security-sensitive. Bahkan dengan bug caller, sistem tetap aman. | `comparePassword(null, hash)` → return false |

Rule of thumb:
- API contract violation → fail-loud
- Security-sensitive path → fail-safe
- User input validation → fail-loud + return user-friendly error message

### 10.9 Idempotent Operation (Seed Pattern)

Idempotent = run berapa kalipun, hasilnya sama. Tidak duplicate / error saat re-run.

**Pattern di Prisma seed:**

```js
// ❌ Non-idempotent (error kalau email sudah ada)
await prisma.user.create({ data: { email: 'admin@x.com', ... } });

// ✅ Idempotent (re-run safe)
await prisma.user.upsert({
  where: { email: 'admin@x.com' },
  update: { /* field yg mau di-refresh */ },
  create: { email: 'admin@x.com', ... }
});
```

`upsert` = "update or insert". Kalau row dengan kondisi `where` ada → update, kalau tidak → create.

### 10.10 ESM (ES Module) vs CommonJS (CJS)

| Aspek | ESM | CJS |
|---|---|---|
| Syntax import | `import x from 'pkg'` | `const x = require('pkg')` |
| Syntax export | `export ...` / `export default ...` | `module.exports = ...` |
| File ext (Node) | `.mjs` atau `package.json type:module` + `.js` | `.cjs` atau default `.js` (kalau type bukan module) |
| Top-level await | ✅ Boleh | ❌ Tidak boleh |
| Tree-shaking | ✅ Bisa | ❌ Lebih sulit |
| Dynamic import | ✅ `await import('x')` | ✅ `require('x')` langsung |

Project GATK pakai ESM:
- `package.json` punya `"type": "module"`
- File `.js` di-treat sebagai ESM
- Wajib pakai full path saat import lokal: `from './password.js'` (tidak boleh skip `.js`)

### 10.11 JSDoc (Type Annotation untuk JavaScript)

Walaupun project pakai JS (bukan TS), tetap bisa dapat type checking di VS Code via JSDoc:

```js
/**
 * @param {string} plain - Plaintext password
 * @returns {Promise<string>} Hash bcrypt
 * @throws {TypeError} kalau plain bukan string
 */
export async function hashPassword(plain) { ... }
```

Manfaat:
- IntelliSense saat ketik
- Type warning kalau salah pakai (kalau JSDoc lint diaktifkan)
- Dokumentasi otomatis muncul saat hover
- Tidak butuh compile step (beda dengan TS)

### 10.12 Istilah Baru di Day 2

| Istilah | Definisi Singkat | Contoh |
|---|---|---|
| **Cuid** | Collision-resistant unique ID. Format sortable, 25 char. | `cle1xqplh0001qzrm5htf6blz` |
| **DDL** | Data Definition Language - SQL untuk struktur (CREATE, ALTER, DROP) | `CREATE TABLE users (...)` |
| **DML** | Data Manipulation Language - SQL untuk data (INSERT, UPDATE, DELETE, SELECT) | `INSERT INTO users VALUES (...)` |
| **Compound index** | Index pada >1 kolom sekaligus | `INDEX(status, created_at)` cepat untuk WHERE status=X ORDER BY created_at |
| **Snapshot field** | Field yang menyimpan nilai pada momen tertentu (tidak ikut berubah kalau source berubah) | `tugas.lokasi_tujuan` di-copy dari `user.divisi` saat tugas dibuat |
| **Cascade delete** | Saat parent dihapus, child ikut terhapus otomatis | Delete permintaan → semua permintaan_item ikut hapus |
| **Restrict delete** | DB tolak hapus parent kalau masih ada child reference | Delete barang error kalau masih ada permintaan_item refer ke barang itu |
| **Poly-reference** | Field FK yang nunjuk ke tabel berbeda tergantung kondisi | `log_stok.referensi_id` |
| **Idempotent** | Run N kali, hasil sama (tidak duplicate / error) | `upsert` |
| **Salt rounds (cost factor)** | Jumlah iterasi bcrypt, makin tinggi makin lambat dan aman | Cost 10 = 1024 iter |
| **Timing attack** | Serangan yang ukur waktu response untuk tebak rahasia | Mitigasi: constant-time compare |
| **Fail-loud / Fail-safe** | Filosofi error handling | Throw vs return safe default |
| **Event loop** | Mekanisme Node untuk async I/O di single-threaded model | `bcrypt async` pakai thread pool, ga block event loop |
| **libuv thread pool** | Pool thread bawaan Node untuk operasi blocking | Default 4 worker, configurable via UV_THREADPOOL_SIZE |

---

## Penutup Day 2

**Status:**
- ✅ Phase 1 Step 1.2 selesai 100% (database foundation tegak)
- ✅ Phase 1 Step 1.3 progress 2/5 (bcrypt + password utility)

**Yang sudah berdiri:**
- 8 tabel + 5 enum di PostgreSQL, sinkron 100% dengan schema design
- Migration tracked (`20260525152536_init`)
- Prisma Client siap dipakai (v6.19.3)
- bcrypt 6.0.0 installed + smoke tested
- Password utility production-ready

**Yang akan dikerjakan Day 3:**
- Step 1.3.3: Tulis `prisma/seed.js` (3 user + 5 barang via upsert)
- Step 1.3.4: Konfigurasi `package.json prisma.seed` untuk ESM
- Step 1.3.5: Run seed + verifikasi via SQL query
- Closing Phase 1 + git commit
- Mulai Phase 2 (Auth) kalau waktu sempat

**Refleksi Mentor:**
- Mid-stride locked change (DISTRIBUSI → PERMINTAAN_DISETUJUI) berhasil diatasi tanpa re-migrate karena struktur kolom tidak berubah. Pelajaran: rancang schema deliberate, tapi tetap fleksibel terhadap business logic refinement.
- EPERM di Windows adalah real annoying issue. Worth waktu 10 menit setup Windows Defender exclusion sebelum Day 3.
- bcrypt 6.0 prebuilt binary untuk Node 22 work flawless di Windows. Hindari `bcryptjs` kecuali ada kendala compile.
- Pattern "plan dulu, code belakangan" tetap efektif. Setiap micro-step bisa diapprove/disesuaikan tanpa rebuild besar.

**Mood meter:** Schema solid, seed tinggal selangkah. Phase 1 hampir tutup, siap masuk Phase 2 (Auth & RBAC).

---

*File ini lanjutan dari `day-1.md`. Akan dilanjutkan dengan `day-3.md` saat sesi berikutnya.*
