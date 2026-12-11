import type { Status } from "./types";

export const STATUSES: Status[] = ["Menunggu", "Diproses", "Selesai", "Ditolak"];

export const STATUS_STYLE: Record<Status, { badge: string; dot: string; hint: string }> = {
  Menunggu: { badge: "bg-amber-50 text-amber-900 ring-amber-300", dot: "bg-amber-500", hint: "Berkas diterima, menunggu diperiksa petugas." },
  Diproses: { badge: "bg-sky-50 text-sky-900 ring-sky-300", dot: "bg-sky-600", hint: "Petugas sedang memverifikasi berkas." },
  Selesai: { badge: "bg-emerald-50 text-emerald-900 ring-emerald-300", dot: "bg-emerald-600", hint: "Surat sudah terbit. Ambil di loket kantor desa." },
  Ditolak: { badge: "bg-red-50 text-red-900 ring-red-300", dot: "bg-red-600", hint: "Pengajuan ditolak. Lihat catatan petugas." },
};

export const AGAMA = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"];
