# GATK — Sistem Informasi Gudang ATK

## Target tech stack (untuk implementasi nyata)
- **Framework:** React + Vite
- **Bahasa:** JavaScript (BUKAN TypeScript) — jangan pakai `.ts/.tsx`, tanpa type annotations
- **Styling:** TailwindCSS
- **Komponen UI:** shadcn/ui

Desain HTML/CSS di proyek ini adalah prototipe visual/UX. Saat handoff atau membuat
komponen, petakan ke shadcn/ui + Tailwind (mis. tabel → `Table`, modal → `Dialog`,
tombol → `Button`, dropdown profil → `DropdownMenu`, badge status → `Badge`,
form Tambah Barang → `Dialog` + `Input`/`Select`).

## Catatan desain
- Aksen biru `#2563EB`; sidebar navy gelap; kanvas terang; kartu putih.
- Font: Plus Jakarta Sans (UI) + JetBrains Mono (kode/angka).
- Sidebar bisa dilipat jadi rail (76px) dengan klik logo GATK.
- Topbar: hanya ikon notifikasi + ikon profil (dropdown: Info Akun, Logout).
