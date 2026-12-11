export type Status = "Menunggu" | "Diproses" | "Selesai" | "Ditolak";

export interface JenisSurat { kode: string; nama: string }
export interface InfoDesa {
  nama_desa: string; kecamatan: string; kabupaten: string; provinsi: string; alamat: string; jam_layanan: string;
  jenis_surat: JenisSurat[];
}
export interface Statistik { penduduk: number; permohonan: number; selesai: number }

export interface PermohonanDibuat { no_resi: string; nama: string; jenis_surat: string; status: Status; tanggal_pengajuan: string }
export interface PermohonanPublik extends PermohonanDibuat { tanggal_selesai: string | null; keterangan_admin: string | null }

export interface Staf { id: string; nama_lengkap: string; jabatan: string; peran: "admin" | "kades" }

export interface Permohonan {
  id: string; no_resi: string; no_surat_resmi: string | null; nik: string; nama: string; dusun: string;
  jenis_surat: string; keperluan: string; no_hp: string; status: Status; keterangan_admin: string | null;
  tanggal_pengajuan: string; tanggal_selesai: string | null;
}
export interface Riwayat { dari: Status | null; ke: Status; keterangan: string | null; waktu: string }
export interface PermohonanDetail extends Permohonan { riwayat: Riwayat[]; transisi_berikut: Status[] }
export type RingkasanStatus = Record<Status, number>;

export interface Penduduk {
  nik: string; no_kk: string; nama: string; tempat_lahir: string; tanggal_lahir: string;
  jenis_kelamin: "Laki-laki" | "Perempuan"; agama: string; pekerjaan: string; dusun: string; alamat: string;
}
export interface Page<T> { items: T[]; total: number; page: number; per_page: number }
export interface DataCetak { surat: Permohonan; penduduk: Penduduk; desa: Record<string, string> }
