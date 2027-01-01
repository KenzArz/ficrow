# ficrow

Platform marketplace freelancer dengan perantara AI. Klien menceritakan kebutuhan proyeknya ke asisten AI, AI menyusun brief/PRD 7 bagian, merekomendasikan freelancer dari database, lalu proses berlanjut ke tawaran, room chat, kontrak, pembayaran escrow bertahap (DP 40% & pelunasan 60%), papan Kanban proyek, dan deliverable terkunci hingga pelunasan.

## Fitur Utama (Full-Stack Laravel 13 + React 19)

- **Autentikasi Nyata & Demo Cepat** (`/login`, `/register`, `/logout`): sesi Laravel berbasis cookie + CSRF, login email/kata sandi, registrasi akun baru (`Klien` / `Freelancer`), serta mode Demo Cepat untuk lingkungan pengembangan (`DEMO_LOGIN_ENABLED=true`).
- **Database Domain UUID v4 + Seeder**: 15 tabel relasional (`users`, `freelancer_profiles`, `briefs`, `candidates`, `projects`, `rooms`, `offers`, `messages`, `contracts`, `kanban_tasks`, `task_checklist_items`, `task_links`, `task_attachments`, `task_activities`, `deliverables`, `project_payments`, `payment_transactions`) dengan seeder lengkap dari data awal.
- **Otorisasi Granular (Laravel Policies)**:
    - Akses `Brief`, `Offer`, `Room`, `Contract`, `Project`, `KanbanTask`, dan `Deliverable` tervalidasi di server.
    - Papan Kanban hanya dapat diubah oleh `Freelancer` proyek; `Klien` melihat progres, menyetujui/merevisi preview, dan melakukan pembayaran.
    - File deliverable `final` terkunci oleh policy dan hanya bisa diunduh klien setelah pelunasan 100%.
- **Asisten AI & Rekomendasi Kanban (NVIDIA NIM OpenAI-Compatible API)**:
    - Mendukung tool calling nyata (`update_brief_draft`, `recommend_freelancers`, serta guard `approvedByClient` untuk `send_offer`) melalui `NVIDIA_API_KEY` & `NVIDIA_MODEL`, dengan fallback deterministik berbasis database jika API key belum diisi.
    - Endpoint rekomendasi papan Kanban berbasis data tugas aktual di database.
- **Escrow Pembayaran Bertahap & Upload File Nyata**:
    - Pencatatan transaksi DP 40% (mengaktifkan proyek `Menunggu DP` → `Berjalan`) dan Pelunasan 60% (`Selesai` + membuka akses file final) pada tabel `project_payments` & `payment_transactions`.
    - Upload & download terotorisasi untuk lampiran tugas dan deliverable di penyimpanan privat (`storage/app/private`).

## Teknologi

- **Backend**: Laravel 13, PHP 8.3+ (diuji pada PHP 8.5), Inertia Laravel 3, Wayfinder
- **Frontend**: React 19, TypeScript 5.7, Inertia React 3, Tailwind CSS 4, Vite (`vite-plus`)
- **Ikon & font**: `lucide-react`, Plus Jakarta Sans
- **Pengujian**: Pest 5 (PHP), Vitest (`vp test`)
- **Format & analisis**: Laravel Pint, PHPStan/Larastan (Level 7), `vp check`, `tsc --noEmit`

## Panduan Instalasi

1. Clone repositori:

```bash
git clone https://github.com/AbdulHalim26/ficrow.git
cd ficrow
```

2. Install dependensi dan siapkan database:

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed --force
```

3. (Opsional) Konfigurasi AI NVIDIA NIM di `.env`:

```env
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=meta/llama-3.3-70b-instruct
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
```

4. Install dependensi frontend & build aset:

```bash
npm install
npm run build
```

5. Jalankan aplikasi:

```bash
composer dev
```

### Akun Demo Hasil Seeder (Password: `password`)

- **Klien**: `rafi@ficrow.test`, `amanda@ficrow.test`
- **Freelancer**: `raika@ficrow.test`, `abdul@ficrow.test`, `nadia@ficrow.test`, `farhan@ficrow.test`

## Perintah Pengembangan & Pengujian

```bash
npm run dev          # Vite dev server
npm run build        # build aset produksi
npm run check        # lint + format check frontend
npm run types:check  # TypeScript type check
npx vp test --run    # unit test frontend (Vitest)
php artisan test     # feature & unit test Laravel (Pest)
composer types:check # PHPStan/Larastan level 7
composer lint:check  # cek format Laravel Pint
composer ci:check    # jalankan seluruh lint, type check, PHPStan, dan test
```
