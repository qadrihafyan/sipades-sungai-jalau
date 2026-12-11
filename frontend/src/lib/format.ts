const TZ = "Asia/Jakarta";

export const tanggal = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(iso));

export const tanggalWaktu = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(iso)) + " WIB";

export const tanggalPendek = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ }).format(new Date(iso));

export const onlyDigits = (v: string, max = 16) => v.replace(/\D/g, "").slice(0, max);

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Terjadi kesalahan.");
