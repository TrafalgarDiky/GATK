## GATK Frontend — Session Summary (Pre-Implementation Gate)

### 1. Primary Request and Intent

Building **GATK — Sistem Informasi Gudang Alat Tulis Kantor**, a KKP (Kuliah Kerja Praktik) project for an office stationery inventory system.

**Active constraints:**

- HARD GATE: Do NOT generate any frontend code until user types `APPROVED: START FRONTEND IMPLEMENTATION`
- PETUGAS = Flutter mobile only — no web UI
- Profile page = read-only (GET /auth/me + POST /auth/change-password only)
- Forgot password = OUT OF SCOPE (admin resets only via POST /users/:id/reset-password)
- Stack locked: React + Vite + JavaScript ONLY (no TypeScript) + TailwindCSS + shadcn/ui

**Session status:**

- Phase 0 (Discovery) — COMPLETE, FINAL
- Phase 1 (Architecture Blueprint) — COMPLETE, FINAL
- Phase 2 (UX Strategy & IA) — COMPLETE, FINAL
- Phase 3 (Implementation Roadmap) — COMPLETE, FINAL
- Current: Awaiting gate phrase to begin M0

---

### 2. Key Technical Decisions

**Auth & Token Strategy:**

- Access token: in-memory (React state / Context) — NOT localStorage
- Refresh token: localStorage key `gatk_refresh_token`
- Silent refresh: Axios interceptor with `_retry` flag + request queue to prevent race condition on concurrent 401s
- `mustChangePassword` flag: whitelists only `/me`, `/logout`, `/refresh` — frontend must redirect to `/ganti-password`

**Account State Machine:**
BELUM_VERIFIKASI → AKTIF / DITOLAK

- `BELUM_VERIFIKASI`: redirect to SP-01 (Akun Menunggu)
- `DITOLAK`: redirect to SP-02 (Akun Ditolak)
- `mustChangePassword = true`: redirect to P-03 (Ganti Password)

**Auth Middleware Chain (backend):**
authenticate → requireActiveAccount → requirePasswordFresh → authorize(role)

**Response Contract:**

```json
// Success
{ "success": true, "data": {}, "message": "" }

// Error
{ "success": false, "error": { "code": "", "message": "", "details": [] } }
Status Enums (11 total):

StatusAdmin: MENUNGGU_ADMIN, DISETUJUI_ADMIN, DITOLAK_ADMIN, SELESAI
StatusTugas: MENUNGGU, DIAMBIL, SEDANG_DIANTAR, SELESAI
StatusAkun: BELUM_VERIFIKASI, AKTIF, DITOLAK
Lock Mechanism (Admin Approval):

Admin MUST POST /permintaan/:id/lock before approve/reject (TTL 15 min)
Lock countdown: recalculate from lockedAt + 15_minutes each tick — NOT decrement a counter (prevents drift)
Approve/Reject buttons NEVER visible before lock acquired
Handle LOCK_EXPIRED with re-lock option
Show "sedang direview admin lain" when locked by another admin
Stok Deduction Timing (Gap G6):

Activity diagram shows deduction at task SELESAI, but actual controller deducts at approvePermintaan (log type PERMINTAAN_DISETUJUI)
Frontend shows stok changes after approve, not after task complete — known behavior, not a bug
State Management:

React Query — all server state
Context API — auth only
No Redux
URL Sync Rule:

ALL filter/search/pagination state MUST be in URL query params (useSearchParams)
Divisi enum (hardcoded): ['HR', 'Finance', 'GA', 'IT']

3. API & Backend Facts
Base URL: http://localhost:3000/api/v1

Seed Credentials:

admin@gatk.dev / Admin123!
staff@gatk.dev / Staff123!
petugas@gatk.dev / Petugas123!
Domain Routers: auth, barang, stok, users, permintaan, tugas, dashboard, laporan

Laporan endpoints (ADMIN only, all 3):

GET /laporan/stok/mutasi
GET /laporan/stok
GET /laporan/pengeluaran
ai-skills path (confirmed): ai-skills/ui-ux-pro-max-skill-main/ui-ux-pro-max-skill-main/
Priority sub-skills: design-system, ui-styling, design

4. Folder Structure (Target)

frontend/
├── src/
│   ├── api/
│   │   ├── client.js
│   │   └── endpoints/
│   │       ├── auth.js
│   │       ├── barang.js
│   │       ├── stok.js
│   │       ├── permintaan.js
│   │       ├── tugas.js
│   │       ├── users.js
│   │       ├── dashboard.js
│   │       └── laporan.js
│   ├── components/
│   │   ├── ui/                    # shadcn generated
│   │   └── shared/
│   │       ├── StatusBadge.jsx    ← MUST exist before any page
│   │       ├── DataTable.jsx
│   │       ├── PageHeader.jsx
│   │       ├── ConfirmDialog.jsx
│   │       ├── LoadingSkeleton.jsx
│   │       ├── EmptyState.jsx
│   │       └── ErrorAlert.jsx
│   ├── contexts/
│   │   └── AuthContext.jsx
│   ├── hooks/
│   │   └── useAuth.js (+ domain hooks per milestone)
│   ├── layouts/
│   │   ├── AppShell.jsx
│   │   ├── AuthLayout.jsx
│   │   └── Sidebar.jsx
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── GantiPasswordPage.jsx
│   │   ├── special/
│   │   │   ├── AkunMenunggu.jsx
│   │   │   └── AkunDitolak.jsx
│   │   ├── admin/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── BarangListPage.jsx
│   │   │   ├── BarangCreatePage.jsx
│   │   │   ├── BarangEditPage.jsx
│   │   │   ├── PermintaanListPage.jsx
│   │   │   ├── PermintaanDetailPage.jsx
│   │   │   ├── TugasMonitoringPage.jsx
│   │   │   ├── StokLogPage.jsx
│   │   │   ├── StokMasukPage.jsx
│   │   │   ├── LaporanPengeluaranPage.jsx
│   │   │   ├── LaporanStokPage.jsx
│   │   │   ├── LaporanMutasiPage.jsx
│   │   │   ├── UsersListPage.jsx
│   │   │   ├── UserCreatePage.jsx
│   │   │   ├── UserEditPage.jsx
│   │   │   ├── UserResetPasswordPage.jsx
│   │   │   └── ProfilPage.jsx
│   │   └── staff/
│   │       ├── DashboardPage.jsx
│   │       ├── BarangListPage.jsx
│   │       ├── PermintaanListPage.jsx
│   │       ├── PermintaanCreatePage.jsx
│   │       ├── PermintaanDetailPage.jsx
│   │       └── ProfilPage.jsx
│   ├── router/
│   │   ├── index.jsx
│   │   ├── AdminRoutes.jsx
│   │   └── StaffRoutes.jsx
│   └── utils/
│       ├── formatDate.js
│       ├── statusConfig.js
│       └── cn.js
├── .env.example
├── tailwind.config.js
└── vite.config.js
5. Screen Inventory (28 screens)
ID	Screen	Role	Path
P-01	Login	Public	/login
P-02	Register	Public	/register
P-03	Ganti Password	Auth	/ganti-password
SP-01	Akun Menunggu Verifikasi	Auth	/akun-menunggu
SP-02	Akun Ditolak	Auth	/akun-ditolak
A-01	Dashboard Admin	ADMIN	/admin
A-02	List Barang	ADMIN	/admin/barang
A-03	Create Barang	ADMIN	/admin/barang/tambah
A-04	Edit Barang	ADMIN	/admin/barang/:id/edit
A-05	List Permintaan	ADMIN	/admin/permintaan
A-06	Detail Permintaan + Lock/Approve/Reject	ADMIN	/admin/permintaan/:id
A-07	Monitoring Tugas	ADMIN	/admin/tugas
A-08	Log Stok	ADMIN	/admin/stok
A-09	Stok Masuk (Restock)	ADMIN	/admin/stok/masuk
A-10	(Stok detail - if needed)	ADMIN	/admin/stok/:id
A-11	Laporan Pengeluaran	ADMIN	/admin/laporan/pengeluaran
A-12	Laporan Posisi Stok	ADMIN	/admin/laporan/stok
A-13	Laporan Mutasi Stok	ADMIN	/admin/laporan/mutasi
A-14	List Users	ADMIN	/admin/users
A-15	Create User	ADMIN	/admin/users/tambah
A-16	Edit User	ADMIN	/admin/users/:id/edit
A-17	Profil Admin	ADMIN	/admin/profil
S-01	Dashboard Staff	STAFF	/staff
S-02	Katalog Barang	STAFF	/staff/barang
S-03	List Permintaan Saya	STAFF	/staff/permintaan
S-04	Buat Permintaan	STAFF	/staff/permintaan/buat
S-05	Detail Permintaan Saya	STAFF	/staff/permintaan/:id
S-06	Profil Staff	STAFF	/staff/profil
6. Milestone Plan (M0–M8)
Milestone	Scope	Screens	Est.
M0	Scaffold + Foundation	—	1 day
M1	Auth Shell (Login/Register/Guards/Token/Special)	P-01, P-02, SP-01, SP-02, P-03	2 days
M2	AppShell + Layout + All Shared Components	—	1.5 days
M3	Admin Dashboard + Barang CRUD	A-01, A-02, A-03, A-04	2 days
M4	Admin Permintaan + Lock Mechanism	A-05, A-06	2.5 days
M5	Admin Stok + Monitoring Tugas	A-07, A-08, A-09, A-10	1.5 days
M6	Admin Laporan + User Management + Profil	A-11–A-17	2 days
M7	Staff All 6 Screens	S-01–S-06	1.5 days
M8	QA, Hardening, KKP Evidence	All 28	2 days
M0 scope (first to execute after gate):

npm create vite@latest frontend -- --template react (JavaScript, NOT TypeScript)
Install: tailwindcss, @tanstack/react-query, axios, react-router-dom, react-hot-toast
Init Tailwind + shadcn/ui
Create src/api/client.js (axios instance placeholder)
Create src/utils/cn.js, src/utils/formatDate.js, src/utils/statusConfig.js
Create .env.example with VITE_API_URL and VITE_APP_NAME
Verify npm run dev and npm run build succeed
Output rule: generate PER FILE and PER MILESTONE only — never dump everything at once.

7. Open Ambiguities
ID	Question	Needed Before
AQ-6	gambarUrl in GET /barang response — relative path or full URL? Affects <img src> rendering	M3
AQ-7	KKP indikator h & o — does "mobile DevTools view" satisfy "2 platforms" or must Flutter APK exist?	M8
8. KKP Indicators Mapping (17 total, a–q)
Ind.	Description	Frontend Evidence
a	Multi-platform, tested on different platforms	Web (Chrome) + mobile DevTools OR Flutter APK
b	Problem drives topic	Latar belakang doc
c	Input→method→output described in BAB III	API docs + screen flows
d	Security (JWT encryption)	JWT auth implementation
e	Testing required	Manual client test screenshots
f	Web service method stated	REST API documented
g	Service/layout design explained	UI wireframes + architecture doc
h	Client testing from min 2 platforms (NOT Postman)	Web browser + mobile/DevTools
i	Quality testing of web service/app	Functional test results
j	Clearly stated: pemanfaatan vs pembuatan API	System docs — "pembuatan API"
k	API security	JWT + RBAC middleware chain
l	Web service architecture + detailed endpoints	API inventory table
m	API built by self	Backend codebase evidence
n	Authentication for API access	JWT auth flow
o	API applied on min 2 platforms	Web + mobile (AQ-7 open)
p	Document endpoint, parameter, response	api-samples.http + API docs
q	Testing required	Same as e
9. Business Rules (Non-Negotiable)

Staff submit request
→ Admin lock (TTL 15 min)
→ Admin approve/reject
→ Task created (if approved)
→ Petugas take task
→ Start delivery
→ Complete delivery
Inventory NEVER goes negative
Approval CANNOT be bypassed
Task completion CANNOT bypass workflow
Dashboard/reporting are READ-ONLY
StatusBadge.jsx MUST be centralized — no inline status colors
error.details[] from API MUST render per-field in forms
Page number + filter MUST sync to URL query params
10. Pending Tasks (In Order)
GATE — await APPROVED: START FRONTEND IMPLEMENTATION
AQ-6 — resolve gambarUrl format before M3
AQ-7 — resolve "2 platforms" before M8
M0 — Scaffold & Foundation
M1 — Auth Shell
M2 — AppShell + Layout + Shared Components
M3 — Admin Dashboard + Barang
M4 — Admin Permintaan + Lock Mechanism (most complex)
M5 — Admin Stok + Monitoring
M6 — Admin Laporan + User Management + Profil
M7 — Staff All 6 Screens
M8 — QA, Hardening, KKP Evidence

```


## Locked Corrections (Post-Compaction)

1. PETUGAS web does NOT exist.
Only ADMIN and STAFF web role.

2. User management final structure:
- UsersListPage.jsx
- UserCreatePage.jsx
- UserDetailPage.jsx

No dedicated:
- UserEditPage.jsx (edit is an action inside UserDetailPage)
- UserResetPasswordPage.jsx (reset password is an action inside UserDetailPage)

UserDetailPage.jsx handles: detail view, edit actions (PUT /users/:id), verify/reject account (PATCH /users/:id/status or equivalent), and reset password (POST /users/:id/reset-password).

3. Dashboard (A-01) must use GET /dashboard/admin only.
Do NOT use GET /barang/low-stock or any other endpoint for dashboard data.
Never invent endpoints not defined in the backend contracts.

4. Open Ambiguities (remaining):
- AQ-6: gambarUrl format (relative vs absolute URL) — needed before M3
- AQ-7: KKP "2 platforms" — DevTools vs Flutter APK — needed before M8