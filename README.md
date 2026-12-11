# SIPADES Sungai Jalau

Sistem Informasi Pelayanan Administrasi Desa Sungai Jalau (v2). Aplikasi web untuk layanan surat desa: warga mengajukan surat dan melacak statusnya; perangkat desa memverifikasi, menerbitkan, mencetak surat, serta mengelola data penduduk.

Perombakan dari versi PHP (`sipades_sungai_jalau`) ke stack **React + Tailwind + FastAPI + Supabase (Postgres + Auth)** dengan perbaikan keamanan, validasi, dan jejak status.

## Fitur

### Portal warga (publik, tanpa login)
- **Ajukan surat** (`/ajukan`): cari NIK yang sudah terdaftar, pilih jenis surat, isi nomor HP & keperluan. Sistem memberi **nomor resi** (`RESI-YYMMDD-XXXX`).
- **Lacak status** (`/lacak`): cari dengan nomor resi atau NIK. Hasil disamarkan untuk privasi (nama disamarkan, tanpa NIK/HP/alamat lengkap), dibatasi laju per IP.
- **Info desa & statistik** di beranda (jumlah penduduk, total/bulan ini/selesai).

### Panel perangkat desa (login Supabase Auth)
- **Dashboard** (`/admin`): ringkasan status, daftar permohonan (filter status, cari resi/nama), ubah status dengan catatan, lihat riwayat status.
- **Cetak surat** (`/admin/cetak/:id`): data cetak surat resmi (hanya untuk status Selesai, bernomor surat); cetak lewat dialog browser / simpan PDF.
- **Data penduduk** (`/admin/penduduk`): tambah/ubah/hapus, cari & filter dusun. Hapus ditolak bila penduduk masih punya permohonan.
- **Akun master admin**: dibuat/di-sinkronkan otomatis saat backend start dari variabel env (lihat Konfigurasi).

## Arsitektur

```
Browser (React/Vite) --/api--> FastAPI --service_role--> Supabase Postgres
      |                           ^
      +-- login/logout --> Supabase Auth  (token diverifikasi FastAPI ke /auth/v1/user)
```

- **Frontend** (`frontend/`): Vite + React 18 + TypeScript + Tailwind + React Query + React Router. Supabase JS hanya untuk login staf (`signInWithPassword`); semua data lewat API FastAPI.
- **Backend** (`backend/`): FastAPI (Python). Lapisan: `domain/` aturan bisnis murni, `services/` logika, `repositories/` akses data (`supabase_repo` + `memory` untuk uji), `api/` rute, `core/` konfigurasi/auth/rate-limit, `schemas/` model Pydantic.
- **Database** (`supabase/`): skema Postgres, fungsi atomik `ubah_status_surat` (validasi alur + penomoran + riwayat dalam satu transaksi), RLS aktif tanpa policy (anon key tidak bisa baca/tulis tabel langsung).

## Struktur proyek

```
.
├── backend/
│   ├── app/
│   │   ├── api/          # rute: public.py, admin.py, deps.py (auth/rate-limit)
│   │   ├── core/         # config.py, security.py (verifikasi token), ratelimit.py
│   │   ├── domain/       # rules.py (status/alur/resi/NIK/HP/masking), errors.py
│   │   ├── repositories/ # base.py, supabase_repo.py, memory.py
│   │   ├── schemas/      # models.py (Pydantic)
│   │   ├── services/     # surat.py, penduduk.py
│   │   └── main.py       # app factory + static frontend (opsional)
│   ├── scripts/
│   │   ├── create_staff.py        # buat akun staf manual
│   │   └── ensure_master_admin.py # buat/sinkron akun master dari env
│   ├── tests/            # test_rules.py, test_api.py (in-memory)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── features/     # public/, admin/, auth/
│   │   ├── components/   # ui + layout
│   │   ├── lib/          # api.ts, supabase.ts, format.ts
│   │   └── App.tsx       # routing
│   ├── package.json
│   └── .env.example
└── supabase/
    ├── migrations/0001_schema.sql
    ├── migrations/0002_functions.sql
    └── seed.sql
```

## Prasyarat

- Python 3.11+ (disarankan 3.12)
- Node.js 18+ (disarankan 22+; `@supabase/supabase-js` v2 memberi peringatan engine di Node < 22)
- Proyek [Supabase](https://supabase.com) (URL + anon/publishable key + service_role/secret key)

## Menjalankan (lokal)

### 1) Siapkan database Supabase
1. Buat proyek Supabase, lalu ambil dari **Project Settings > API**: `Project URL`, key anon/publishable, key service_role/secret (dan password database bila perlu akses SQL langsung).
2. Terapkan skema (berurutan), pilih salah satu:
   - **SQL Editor (dashboard):** jalankan isi `supabase/migrations/0001_schema.sql`, lalu `0002_functions.sql`, lalu `supabase/seed.sql`.
   - **CLI:** `npx supabase login` → `npx supabase link --project-ref <ref>` → `npx supabase db push` (dari root repo).
3. `seed.sql` mengisi 5 jenis surat, pengaturan desa contoh, dan contoh penduduk. Sesuaikan `pengaturan_desa` (nama kades/alamat/kode) dengan data asli.

### 2) Backend
```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # lalu isi nilai (lihat Konfigurasi)
python -m uvicorn app.main:app_factory --factory --reload --port 8000
```
- API: http://localhost:8000 (health: `/api/health`, docs: `/docs`).
- Saat start, backend otomatis membuat/menyinkronkan **akun master admin** dari `MASTER_ADMIN_*` di `.env` (idempoten).

### 3) Frontend
```bash
cd frontend
npm install
cp .env.example .env   # isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:5173
```
Dev server mem-proxy `/api` ke `http://localhost:8000` (lihat `vite.config.ts`).

### 4) Login admin
Buka `http://localhost:5173/admin/login` dan masuk dengan akun master dari `.env` (default contoh: `admin@sungaijalau.desa.id` / `Sipades@2026!` — **ganti di `.env`** untuk lingkungan nyata).

## Konfigurasi (environment)

### `backend/.env`
| Variabel | Keterangan |
|---|---|
| `SUPABASE_URL` | URL proyek Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | **RAHASIA** service/secret key (server saja) |
| `SUPABASE_ANON_KEY` | anon/publishable key (untuk verifikasi token) |
| `CORS_ORIGINS` | origin frontend, koma-separator (default `http://localhost:5173`) |
| `SERVE_FRONTEND` | `true` agar FastAPI menyajikan `frontend/dist` |
| `TRUST_PROXY` | `true` jika di balik reverse proxy (percaya `X-Forwarded-For` untuk rate limit) |
| `MASTER_ADMIN_EMAIL` | email akun master (dibuat/di-sync saat start) |
| `MASTER_ADMIN_PASSWORD` | password akun master (di-sync saat start) |
| `MASTER_ADMIN_NAMA` / `MASTER_ADMIN_JABATAN` | profil master |
| `RATE_AJUKAN_*` / `RATE_LACAK_*` | batas laju endpoint publik (per IP, per proses) |

### `frontend/.env`
| Variabel | Keterangan |
|---|---|
| `VITE_SUPABASE_URL` | URL proyek Supabase |
| `VITE_SUPABASE_ANON_KEY` | **hanya** anon/publishable key (aman untuk klien) |
| `VITE_API_URL` | kosongkan bila pakai proxy/satu domain; isi jika API di domain lain |

> Jangan pernah menaruh `service_role/secret key` di frontend atau commit `.env`. Rotasi key bila sempat terekspos.

## Akun staf & master admin

- **Master admin (default):** diatur lewat `MASTER_ADMIN_*` di `backend/.env`; dibuat/diupdate otomatis saat backend start (`scripts/ensure_master_admin.py`, upsert ke Supabase Auth + tabel `profil_staf`, peran `admin`).
- **Tambah staf manual:**
  ```bash
  cd backend
  .\.venv\Scripts\python.exe scripts/create_staff.py --email staf@desa.id --nama "Nama" --jabatan "Jabatan" --peran admin
  ```
  (`--peran` `admin`|`kades`, password diminta interaktif, min 10 karakter).
- Otorisasi: token Supabase diverifikasi ke endpoint Auth, lalu dicocokkan ke baris `profil_staf` (akun tanpa profil ditolak).

## API (ringkas)

Publik:
- `GET /api/health`
- `GET /api/public/info` — profil desa + jenis surat aktif
- `GET /api/public/statistik`
- `POST /api/public/permohonan` — ajukan (rate-limited)
- `GET /api/public/lacak?kode=` — lacak resi/NIK (rate-limited, data tersamar)

Admin (Bearer token Supabase):
- `GET /api/admin/me`, `GET /api/admin/ringkasan`
- `GET/POST /api/admin/permohonan...` (daftar, detail, ubah status, data cetak)
- `GET/POST/PUT/DELETE /api/admin/penduduk...`, `GET /api/admin/dusun`

Dokumentasi interaktif: `http://localhost:8000/docs`.

## Aturan bisnis penting

- **Alur status:** `Menunggu -> Diproses -> Selesai`; `Menunggu/Diproses -> Ditolak`; `Ditolak -> Diproses`; `Selesai` final. Transisi tidak valid ditolak; penolakan wajib alasan (catatan).
- **Nomor surat** berurutan per tahun per kode jenis, diterbitkan atomik saat status menjadi `Selesai` (`ubah_status_surat` di DB, dengan optimistic concurrency).
- **Resi** acak tidak mudah ditebak (`RESI-YYMMDD-XXXX`), NIK/HP divalidasi & dinormalisasi.
- **Privasi lacak publik:** nama disamarkan (`Budi S.`), NIK/HP/alamat tidak diekspos.
- **Integritas:** hapus penduduk ditolak jika masih punya permohonan; jenis surat nonaktif tidak bisa dipilih.

## Pengujian

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -q      # 22 tes (rules + API end-to-end, repo in-memory)
```
```bash
cd frontend
npm run build   # type-check + build produksi
```

## Deploy (satu server)

```bash
cd frontend && npm run build
```
Set `SERVE_FRONTEND=true` pada `backend/.env`, lalu jalankan uvicorn; FastAPI menyajikan `frontend/dist` (SPA fallback). Di belakang reverse proxy set `TRUST_PROXY=true`.

## Catatan keamanan & batasan

- Service/secret key hanya di server (`backend/.env`); frontend hanya pakai anon key.
- RLS aktif tanpa policy pada tabel: akses data hanya lewat backend (service role). Jangan buka policy anon.
- Rate limit in-memory (per proses); untuk banyak instance gunakan penyimpanan bersama (mis. Redis).
- Teks cetak surat masih generik; sesuaikan template per jenis surat bila diperlukan.
- `create_staff.py` / verifikasi token Supabase Auth bergantung pada proyek Supabase yang dikonfigurasi; pastikan `.env` valid sebelum dipakai.
