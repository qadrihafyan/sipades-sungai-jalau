import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Spinner } from "@/components/ui/Button";
import { Alert, EmptyState, StatusBadge } from "@/components/ui/Feedback";
import { api } from "@/lib/api";
import { STATUS_STYLE } from "@/lib/constants";
import { tanggalWaktu } from "@/lib/format";
import type { PermohonanPublik, Status } from "@/lib/types";

const LANGKAH: Status[] = ["Menunggu", "Diproses", "Selesai"];

function Progress({ status }: { status: Status }) {
  if (status === "Ditolak") return <p className="text-sm font-semibold text-red-800">Pengajuan ditolak.</p>;
  const idx = LANGKAH.indexOf(status);
  return (
    <ol className="flex items-center gap-2" aria-label="Tahapan">
      {LANGKAH.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2" aria-current={i === idx ? "step" : undefined}>
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= idx ? "bg-river-700 text-white" : "bg-ink-100 text-ink-500"}`}>{i < idx ? "✓" : i + 1}</span>
          <span className={`text-sm ${i === idx ? "font-bold" : "text-ink-500"}`}>{s}</span>
          {i < LANGKAH.length - 1 && <span className={`h-0.5 flex-1 ${i < idx ? "bg-river-700" : "bg-ink-200"}`} />}
        </li>
      ))}
    </ol>
  );
}

function Hasil({ p }: { p: PermohonanPublik }) {
  return (
    <article className="rounded-xl bg-white p-5 shadow-card ring-1 ring-ink-100">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="tabnum font-display text-xl font-bold">{p.no_resi}</p>
          <p className="text-sm text-ink-500">{p.jenis_surat} · {p.nama}</p>
        </div>
        <StatusBadge status={p.status} />
      </div>
      <Progress status={p.status} />
      <p className="mt-4 text-sm text-ink-700">{STATUS_STYLE[p.status].hint}</p>
      {p.keterangan_admin && (
        <div className="mt-3 rounded-md border-l-4 border-gold-500 bg-gold-100/60 px-3 py-2 text-sm"><b>Catatan petugas:</b> {p.keterangan_admin}</div>
      )}
      <p className="mt-3 text-xs text-ink-500">Diajukan {tanggalWaktu(p.tanggal_pengajuan)}{p.tanggal_selesai ? ` · Selesai ${tanggalWaktu(p.tanggal_selesai)}` : ""}</p>
    </article>
  );
}

export function LacakPage() {
  const [params, setParams] = useSearchParams();
  const kode = params.get("kode") ?? "";
  const [input, setInput] = useState(kode);
  useEffect(() => setInput(kode), [kode]);

  const q = useQuery({ queryKey: ["lacak", kode], queryFn: () => api<PermohonanPublik[]>("/api/public/lacak", { params: { kode } }), enabled: kode.length >= 5, retry: false });

  function submit(e: FormEvent) { e.preventDefault(); setParams(input.trim() ? { kode: input.trim() } : {}); }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-3xl font-bold text-river-900">Lacak surat</h1>
      <p className="mb-5 mt-1 text-ink-700">Masukkan nomor resi atau NIK 16 digit.</p>
      <form onSubmit={submit} className="mb-6 flex flex-wrap gap-2">
        <label htmlFor="kode" className="sr-only">Nomor resi atau NIK</label>
        <input id="kode" value={input} onChange={(e) => setInput(e.target.value)} placeholder="RESI-261203-A7K2" autoComplete="off"
          className="tabnum min-w-[220px] flex-1 rounded-md border border-ink-200 bg-white px-3 py-2.5 focus:border-river-500 focus:outline-none focus:ring-2 focus:ring-river-500/30" />
        <Button type="submit">Lacak</Button>
      </form>

      {q.isFetching && <div className="flex items-center gap-2 text-river-700"><Spinner /> Mencari…</div>}
      {q.error && <Alert>{q.error.message}</Alert>}
      {q.data && q.data.length === 0 && (
        <EmptyState title="Tidak ditemukan">Periksa kembali nomor resi atau NIK. Belum mengajukan? <Link to="/ajukan" className="font-semibold text-river-700 underline">Ajukan surat</Link>.</EmptyState>
      )}
      <div className="space-y-4">{q.data?.map((p) => <Hasil key={p.no_resi} p={p} />)}</div>
    </div>
  );
}
