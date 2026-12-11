import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/Button";
import { Alert, EmptyState, Pagination, StatusBadge } from "@/components/ui/Feedback";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { STATUSES } from "@/lib/constants";
import { tanggalPendek } from "@/lib/format";
import type { Page, Permohonan, RingkasanStatus, Status } from "@/lib/types";
import { PermohonanDrawer } from "./PermohonanDrawer";

const PER_PAGE = 12;

export function DashboardPage() {
  const [status, setStatus] = useState<Status | "">("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const dq = useDebounce(q);
  useEffect(() => setPage(1), [status, dq]);

  const ringkasan = useQuery({ queryKey: ["ringkasan"], queryFn: () => api<RingkasanStatus>("/api/admin/ringkasan", { auth: true }) });
  const list = useQuery({
    queryKey: ["permohonan", status, dq, page],
    queryFn: () => api<Page<Permohonan>>("/api/admin/permohonan", { auth: true, params: { status, q: dq, page, per_page: PER_PAGE } }),
    placeholderData: (prev) => prev,
  });
  const total = ringkasan.data ? STATUSES.reduce((n, s) => n + ringkasan.data[s], 0) : undefined;

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Permohonan surat</h1>
      <p className="mb-5 text-sm text-ink-500">Periksa berkas, ubah status, dan terbitkan surat.</p>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter status">
        {([["", "Semua", total], ...STATUSES.map((s) => [s, s, ringkasan.data?.[s]] as const)] as [Status | "", string, number | undefined][]).map(([val, label, n]) => (
          <button key={label} role="tab" aria-selected={status === val} onClick={() => setStatus(val)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ring-inset ${status === val ? "bg-river-700 text-white ring-river-700" : "bg-white text-ink-700 ring-ink-200 hover:bg-river-50"}`}>
            {label} <span className="tabnum ml-1 opacity-80">{n ?? "–"}</span>
          </button>
        ))}
      </div>

      <label htmlFor="cari" className="sr-only">Cari permohonan</label>
      <input id="cari" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nomor resi, NIK, atau nama…"
        className="mb-4 w-full max-w-md rounded-md border border-ink-200 bg-white px-3 py-2.5 focus:border-river-500 focus:outline-none focus:ring-2 focus:ring-river-500/30" />

      {list.error && <Alert>{list.error.message}</Alert>}
      {list.isLoading ? <div className="py-10 text-river-700"><Spinner className="h-7 w-7" /></div> : list.data && list.data.items.length === 0 ? (
        <EmptyState title="Tidak ada permohonan">Ubah filter status atau kata kunci pencarian.</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-ink-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-100/60 text-ink-700">
                <tr><th className="px-4 py-3 font-semibold">Resi</th><th className="px-4 py-3 font-semibold">Pemohon</th><th className="px-4 py-3 font-semibold">Jenis surat</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {list.data?.items.map((r) => (
                  <tr key={r.id} className="hover:bg-river-50/50">
                    <td className="whitespace-nowrap px-4 py-3"><b className="tabnum">{r.no_resi}</b><div className="text-xs text-ink-500">{tanggalPendek(r.tanggal_pengajuan)}</div></td>
                    <td className="px-4 py-3">{r.nama}<div className="tabnum text-xs text-ink-500">{r.nik} · {r.dusun}</div></td>
                    <td className="px-4 py-3">{r.jenis_surat}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => setOpenId(r.id)} className="rounded-md px-3 py-1.5 font-semibold text-river-700 ring-1 ring-river-300 hover:bg-river-50">Buka</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-ink-100 px-4 py-3">
            {list.data && <Pagination page={page} perPage={PER_PAGE} total={list.data.total} onChange={setPage} />}
          </div>
        </div>
      )}
      <PermohonanDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
