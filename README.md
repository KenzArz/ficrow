# ficrow

Platform marketplace freelancer dengan perantara AI. Klien menceritakan kebutuhan proyeknya ke asisten AI, AI menyusun brief/PRD, merekomendasikan freelancer, lalu proses berlanjut ke tawaran, room chat, kontrak, pembayaran bertahap, dan papan progres proyek.

Saat ini proyek berfokus pada **prototipe frontend**: seluruh halaman, state, dan interaksi menggunakan data dummy di memori. Belum ada database domain, autentikasi nyata, pembayaran nyata, upload file, atau pemanggilan model AI.

## Fitur

- **Login palsu** (`/login`): pilih peran Klien atau Freelancer dan nama pengguna; sesi disimpan di `localStorage`.
- **Dashboard** (`/dashboard`): sapaan, hero pencarian ide proyek (Klien), kartu tawaran, dan daftar proyek aktif.
- **Daftar proyek** (`/proyek`): grid kartu proyek dengan filter kategori/status dan urutan.
- **Asisten AI** (`/asisten`): chat, draft brief 7 bagian, dan panel kandidat freelancer.
- **Room proyek** (`/room/{roomId}`): chat, brief awal, dan panel kontrak dengan simulasi DP.
- **Papan Kanban proyek** (`/proyek/{projectId}`): ringkasan progres, tenggat, pembayaran, hasil akhir, papan tugas per kolom, tambah/edit tugas, drag-and-drop, checklist, tautan, lampiran (metadata mock), label berwarna, kalender tenggat, dan rekomendasi AI mock.

## Teknologi

- **Backend**: Laravel 13, PHP 8.3+ (dikembangkan dengan PHP 8.5), Inertia Laravel 3, Wayfinder
- **Frontend**: React 19, TypeScript 5.7, Inertia React 3, Tailwind CSS 4, Vite (`vite-plus`)
- **Ikon & font**: `lucide-react`, Plus Jakarta Sans
- **Pengujian**: Pest (PHP), Vitest (`vp test`)
- **Format & analisis**: Pint, PHPStan/Larastan, `vp check`, `tsc --noEmit`

## Kebutuhan Sistem

- PHP 8.3 atau lebih baru (disarankan 8.5) beserta ekstensi umum Laravel (`pdo_sqlite`, `mbstring`, `openssl`, dll.)
- Composer 2
- Node.js 22+ dan npm
- SQLite (default database untuk session/cache/queue saat pengembangan)

## Panduan Instalasi

1. Clone repositori:

```bash
git clone https://github.com/KenzArz/ficrow.git
cd ficrow
```

2. Install dependensi PHP dan siapkan environment:

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --force
```

3. Install dependensi frontend dan build aset:

```bash
npm install
npm run build
```

Alternatif: setelah clone, jalankan `composer setup` yang menjalankan `composer install`, menyalin `.env` jika belum ada, `key:generate`, `migrate`, `npm install`, dan `npm run build` sekaligus. Pastikan file `database/database.sqlite` sudah ada sebelum migrasi.

4. Jalankan aplikasi:

```bash
composer dev
```

Perintah ini menjalankan server Laravel, queue listener, log viewer, dan Vite dev server sekaligus. Alternatif manual di dua terminal:

```bash
php artisan serve
npm run dev
```

5. Buka `http://localhost:8000` lalu masuk melalui halaman `/login` dengan memilih peran dan pengguna dummy.

## Perintah Pengembangan

```bash
npm run dev          # Vite dev server
npm run build        # build aset produksi
npm run check        # lint + format check frontend
npm run check:fix    # perbaiki format/lint frontend
npm run types:check  # TypeScript type check
npx vp test --run    # unit test frontend (Vitest)
php artisan test     # test Laravel (Pest)
composer ci:check    # lint, type check, PHPStan, dan seluruh test
vendor/bin/pint      # format PHP
```

## Struktur Proyek

```
app/                         # kode Laravel (minimal, tanpa controller domain)
routes/web.php               # route Inertia
resources/
  css/                       # tokens.css, layout.css, app.css (Tailwind 4)
  js/
    pages/                   # login, dashboard, projects, assistant, room, project
    components/              # ui, dashboard, assistant, room, project
    context/                 # AuthContext (login palsu)
    data/                    # data dummy JSON
    services/                # dataService.ts, aiService.ts (mock)
    lib/                     # helper format, kanban, brief, utils
    types/                   # tipe data bersama
  views/app.blade.php
tests/                       # test feature/unit Laravel
docs/
  PRD.md                     # kebutuhan produk dan rencana batch
  ai-tools.md                # spesifikasi tools AI
  design/                    # referensi desain
```

## Catatan dan Batasan

- Semua perubahan data (tugas, checklist, lampiran, pembayaran, kontrak, dll.) hanya tersimpan di memori dan hilang saat halaman di-refresh.
- Login bukan autentikasi nyata; peran dan pengguna disimpan di `localStorage`.
- `resources/js/services/aiService.ts` mengembalikan respons tiruan; tidak ada SDK/API AI yang dipanggil. Placeholder `NVIDIA_API_KEY` dan `NVIDIA_MODEL` di `.env.example` belum digunakan.
- Lampiran tugas hanya metadata mock (nama, ukuran, jenis); tidak ada upload ke server.
- Halaman Tagihan & Escrow, Profil, dan Pengaturan belum tersedia.
