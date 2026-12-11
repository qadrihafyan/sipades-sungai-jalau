import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { tanggalWaktu } from "@/lib/format";
import type { PermohonanDibuat } from "@/lib/types";

/** Karcis bukti pengajuan, bentuknya meniru nomor antrean di loket kantor desa. */
export function Ticket({ data, desa }: { data: PermohonanDibuat; desa: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(data.no_resi); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* tidak didukung */ }
  }
  return (
    <div className="mx-auto max-w-md">
      <div className="overflow-hidden rounded-lg shadow-card">
        <div className="bg-river-800 px-6 pb-5 pt-6 text-white">
          <p className="text-xs font-semibold text-river-100">Bukti pengajuan · Desa {desa}</p>
          <p className="mt-3 text-sm text-river-100">Nomor resi</p>
          <p className="tabnum break-all font-display text-3xl font-bold tracking-wide text-gold-400" data-testid="resi">{data.no_resi}</p>
        </div>
        <div className="relative border-b-2 border-dashed border-ink-200 bg-white px-6 py-5">
          <span aria-hidden className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-paper" />
          <span aria-hidden className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full bg-paper" />
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
            <dt className="text-ink-500">Pemohon</dt><dd className="font-semibold">{data.nama}</dd>
            <dt className="text-ink-500">Jenis surat</dt><dd className="font-semibold">{data.jenis_surat}</dd>
            <dt className="text-ink-500">Diajukan</dt><dd>{tanggalWaktu(data.tanggal_pengajuan)}</dd>
            <dt className="text-ink-500">Status</dt><dd>{data.status}</dd>
          </dl>
        </div>
        <div className="bg-white px-6 py-5">
          <p className="mb-4 text-sm text-ink-700">Simpan nomor resi ini. Anda memerlukannya untuk melacak status surat.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={copy}>{copied ? "Tersalin" : "Salin nomor resi"}</Button>
            <Link to={`/lacak?kode=${data.no_resi}`} className="inline-flex items-center rounded-md bg-river-700 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-river-800">Lacak surat ini</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
