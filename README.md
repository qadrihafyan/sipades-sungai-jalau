# SIPADES Sungai Jalau v2 — React + Tailwind + FastAPI + Supabase

Perombakan dari versi PHP (`sipades_sungai_jalau`). Fungsi tetap sama: warga mengajukan surat dan melacak
statusnya; perangkat desa memverifikasi, menerbitkan, dan mencetak surat serta mengelola data penduduk.

## Arsitektur

```
Browser (React) --/api--> FastAPI --service_role--> Supabase Postgres
      |                      ^
      +-- login --> Supabase Auth -- token diverifikasi FastAPI
```
- **Frontend** (`frontend/`): Vite + React + TypeScript + Tailwind + React Query. Supabase hanya dipakai untuk login staf.
- **Backend** (`backend/`): `domain/` aturan bisnis murni, `services/` logika layanan, `repositories/` akses data
  (Supabase dan in-memory untuk uji), `api/` rute, `core/` konfigurasi, auth, pembatas laju.
- **Database** (`supabase/`): skema, fungsi atomik `ubah_status_surat`, RLS aktif tanpa policy (anon key tidak bisa membaca apa pun).

## Perbaikan dari versi PHP
| Masalah lama | Sekarang |
|---|---|
| Password admin MD5, akun bawaan terisi di form login | Supabase Auth; tidak ada kredensial bawaan |
| Query string disusun manual, output tanpa escape | Query terparameter (PostgREST), validasi Pydantic, React meng-escape output |
| Cek status via NIK membuka nama, dusun, dsb. | Nama disamarkan ("Budi S."), tanpa NIK/HP; pembatas laju per IP |
| Status bisa diubah ke mana saja; nomor surat acak (`rand`) | Alur status tervalidasi (Selesai final, tolak wajib alasan); nomor surat berurutan per tahun, atomik di DB |
| Hapus penduduk ikut menghapus semua suratnya | Ditolak jika masih punya permohonan |
| Nama Kades dan alamat tertulis di kode | Tabel `pengaturan_desa` |
| Tidak ada jejak perubahan | Tabel `riwayat_status` (tampil di panel) |
| Dua petugas mengubah surat bersamaan | Optimistic concurrency (409 dan pesan jelas) |

Perubahan perilaku yang disengaja: pengecekan publik memakai nomor resi atau NIK dengan data tersamar, dan alur status
tidak lagi bebas (Menunggu > Diproses > Selesai; Ditolak dari Menunggu/Diproses; Ditolak > Diproses; Selesai final).

## Menjalankan

1. **Supabase**: buat proyek. Di SQL Editor jalankan berurutan `supabase/migrations/0001_schema.sql`, `0002_functions.sql`,
   lalu `supabase/seed.sql` (data contoh; ubah nama Kades/alamat di `pengaturan_desa` sesuai data asli).
2. **Backend**:
   ```bash
   cd backend && python -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env   # isi SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
   python scripts/create_staff.py --email petugas@desa.id --nama "Nama Petugas" --jabatan "Kaur Pelayanan"
   uvicorn app.main:app_factory --factory --reload      # http://localhost:8000/docs
   ```
3. **Frontend**: `cd frontend && npm install && cp .env.example .env` (isi URL dan **anon** key), lalu `npm run dev` -> http://localhost:5173
4. **Produksi satu server**: `npm run build`, set `SERVE_FRONTEND=true` di `backend/.env`; FastAPI menyajikan `frontend/dist`.
   Di belakang reverse proxy set `TRUST_PROXY=true` agar pembatas laju membaca IP asli.

Jangan pernah menaruh `service_role` key di frontend atau Git.

## Pengujian
- `cd backend && pytest -q`: 22 tes (aturan bisnis, API end-to-end dengan repository in-memory, alur status, penomoran, privasi, CRUD).
- `cd frontend && npm run build`: type-check dan build produksi.

## Yang sudah dan belum diverifikasi
- Sudah dijalankan: tes backend; migrasi SQL, fungsi `ubah_status_surat`, dan RLS pada PostgreSQL 16 lokal (dengan stub skema `auth`);
  build frontend; semua halaman dicoba di browser headless terhadap backend in-memory (ajukan, lacak, proses, terbitkan, cetak).
- **Belum dijalankan terhadap proyek Supabase sungguhan**: `SupabaseRepository` (supabase-py), verifikasi token Supabase Auth,
  dan `create_staff.py`. Lakukan satu kali uji coba penuh setelah mengisi `.env`.
- Pembatas laju bersifat per proses (in-memory); untuk banyak instance gunakan Redis.
- Cetak memakai dialog cetak browser (bisa Simpan sebagai PDF). Teks surat generik seperti versi lama; sesuaikan per jenis surat bila perlu.
