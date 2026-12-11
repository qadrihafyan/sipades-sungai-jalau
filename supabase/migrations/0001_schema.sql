-- SIPADES Sungai Jalau — skema Supabase (PostgreSQL)
-- Jalankan di Supabase Dashboard > SQL Editor, atau `supabase db push`.
-- Backend FastAPI memakai service_role key; RLS diaktifkan tanpa policy sehingga
-- akses langsung dengan anon key ke semua tabel DITOLAK.

create extension if not exists pgcrypto;

-- ---------- Tipe ----------
do $$ begin
  create type status_surat as enum ('Menunggu', 'Diproses', 'Selesai', 'Ditolak');
exception when duplicate_object then null; end $$;

-- ---------- Pengaturan desa (satu baris) ----------
create table if not exists pengaturan_desa (
  id               int primary key default 1 check (id = 1),
  nama_desa        text not null,
  kecamatan        text not null,
  kabupaten        text not null,
  provinsi         text not null,
  alamat           text not null,
  nama_kades       text not null,
  jam_layanan      text not null,
  kode_klasifikasi text not null default '470',
  kode_desa        text not null default 'DS-SJ'
);

-- ---------- Profil staf (terhubung ke Supabase Auth) ----------
create table if not exists profil_staf (
  id           uuid primary key references auth.users(id) on delete cascade,
  nama_lengkap text not null,
  jabatan      text not null,
  peran        text not null default 'admin' check (peran in ('admin', 'kades')),
  aktif        boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ---------- Master jenis surat ----------
create table if not exists jenis_surat (
  kode  text primary key,
  nama  text not null unique,
  aktif boolean not null default true,
  urutan int not null default 0
);

-- ---------- Penduduk ----------
create table if not exists penduduk (
  nik           text primary key check (nik ~ '^[0-9]{16}$'),
  no_kk         text not null check (no_kk ~ '^[0-9]{16}$'),
  nama          text not null,
  tempat_lahir  text not null,
  tanggal_lahir date not null,
  jenis_kelamin text not null check (jenis_kelamin in ('Laki-laki', 'Perempuan')),
  agama         text not null,
  pekerjaan     text not null,
  dusun         text not null,
  alamat        text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_penduduk_nama on penduduk (lower(nama));
create index if not exists idx_penduduk_dusun on penduduk (dusun);

-- ---------- Permohonan surat ----------
create table if not exists permohonan_surat (
  id                uuid primary key default gen_random_uuid(),
  no_resi           text not null unique,
  no_surat_resmi    text unique,
  nik               text not null references penduduk(nik) on delete restrict,
  jenis_surat       text not null references jenis_surat(nama) on update cascade,
  keperluan         text not null,
  no_hp             text not null,
  status            status_surat not null default 'Menunggu',
  keterangan_admin  text,
  tanggal_pengajuan timestamptz not null default now(),
  tanggal_selesai   timestamptz,
  diproses_oleh     uuid references profil_staf(id) on delete set null
);
create index if not exists idx_permohonan_status on permohonan_surat (status, tanggal_pengajuan desc);
create index if not exists idx_permohonan_nik on permohonan_surat (nik);

-- ---------- Riwayat perubahan status (jejak audit) ----------
create table if not exists riwayat_status (
  id         bigserial primary key,
  surat_id   uuid not null references permohonan_surat(id) on delete cascade,
  dari       status_surat,
  ke         status_surat not null,
  keterangan text,
  oleh       uuid references profil_staf(id) on delete set null,
  waktu      timestamptz not null default now()
);
create index if not exists idx_riwayat_surat on riwayat_status (surat_id, waktu);

-- ---------- Penomoran surat resmi per tahun ----------
create table if not exists nomor_surat_counter (
  tahun    int primary key,
  terakhir int not null default 0
);

-- ---------- View untuk daftar/pencarian (gabungan surat + penduduk) ----------
create or replace view v_permohonan as
select p.*, w.nama, w.dusun
from permohonan_surat p
join penduduk w on w.nik = p.nik;

-- ---------- Keamanan: RLS aktif, tanpa policy (hanya service_role yang lolos) ----------
alter table pengaturan_desa     enable row level security;
alter table profil_staf         enable row level security;
alter table jenis_surat         enable row level security;
alter table penduduk            enable row level security;
alter table permohonan_surat    enable row level security;
alter table riwayat_status      enable row level security;
alter table nomor_surat_counter enable row level security;

revoke all on v_permohonan from anon, authenticated;

-- service_role (dipakai backend) harus dapat mengakses semua objek; Supabase biasanya sudah memberi ini.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
