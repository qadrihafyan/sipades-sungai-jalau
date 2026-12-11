import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button, Spinner } from "@/components/ui/Button";
import { Alert, EmptyState, Pagination } from "@/components/ui/Feedback";
import { Modal } from "@/components/ui/Modal";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { tanggalPendek } from "@/lib/format";
import type { Page, Penduduk } from "@/lib/types";
import { PendudukForm } from "./PendudukForm";

const PER_PAGE = 15;

export function PendudukPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [dusun, setDusun] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ open: boolean; row: Penduduk | null }>({ open: false, row: null });
  const [del, setDel] = useState<Penduduk | null>(null);
  const dq = useDebounce(q);
  useEffect(() => setPage(1), [dq, dusun]);

  const dusunList = useQuery({ queryKey: ["dusun"], queryFn: () => api<string[]>("/api/admin/dusun", { auth: true }) });
  const list = useQuery({
    queryKey: ["penduduk", dq, dusun, page],
    queryFn: () => api<Page<Penduduk>>("/api/admin/penduduk", { auth: true, params: { q: dq, dusun, page, per_page: PER_PAGE } }),
    placeholderData: (prev) => prev,
  });
  const remove = useMutation({
    mutationFn: (nik: string) => api<void>(`/api/admin/penduduk/${nik}`, { method: "DELETE", auth: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["penduduk"] }); qc.invalidateQueries({ queryKey: ["dusun"] }); qc.invalidateQueries({ queryKey: ["stat"] }); setDel(null); },
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Data penduduk</h1>
          <p className="text-sm text-ink-500">Data induk yang dipakai untuk memvalidasi NIK pemohon.</p>
        </div>
        <Button onClick={() => setForm({ open: true, row: null })}>Tambah penduduk</Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <label htmlFor="cari-p" className="sr-only">Cari penduduk</label>
        <input id="cari-p" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari NIK atau nama…"
          className="w-full max-w-sm rounded-md border border-ink-200 bg-white px-3 py-2.5 focus:border-river-500 focus:outline-none focus:ring-2 focus:ring-river-500/30" />
        <label htmlFor="dusun-f" className="sr-only">Filter dusun</label>
        <select id="dusun-f" value={dusun} onChange={(e) => setDusun(e.target.value)} className="rounded-md border border-ink-200 bg-white px-3 py-2.5">
          <option value="">Semua dusun</option>
          {dusunList.data?.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      {list.error && <Alert>{list.error.message}</Alert>}
      {list.isLoading ? <Spinner className="h-7 w-7" /> : list.data && list.data.items.length === 0 ? (
        <EmptyState title="Data tidak ditemukan">Ubah kata kunci atau tambahkan penduduk baru.</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-ink-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-100/60 text-ink-700">
                <tr><th className="px-4 py-3 font-semibold">Nama / NIK</th><th className="px-4 py-3 font-semibold">Lahir</th><th className="px-4 py-3 font-semibold">Pekerjaan</th><th className="px-4 py-3 font-semibold">Dusun</th><th className="px-4 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {list.data?.items.map((p) => (
                  <tr key={p.nik} className="hover:bg-river-50/50">
                    <td className="px-4 py-3"><b>{p.nama}</b><div className="tabnum text-xs text-ink-500">{p.nik}</div></td>
                    <td className="px-4 py-3">{p.tempat_lahir}, {tanggalPendek(p.tanggal_lahir)}<div className="text-xs text-ink-500">{p.jenis_kelamin}</div></td>
                    <td className="px-4 py-3">{p.pekerjaan}</td>
                    <td className="px-4 py-3">{p.dusun}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button className="mr-2 rounded-md px-3 py-1.5 font-semibold text-river-700 ring-1 ring-river-300 hover:bg-river-50" onClick={() => setForm({ open: true, row: p })}>Ubah</button>
                      <button className="rounded-md px-3 py-1.5 font-semibold text-red-700 ring-1 ring-red-300 hover:bg-red-50" onClick={() => { remove.reset(); setDel(p); }}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-ink-100 px-4 py-3">{list.data && <Pagination page={page} perPage={PER_PAGE} total={list.data.total} onChange={setPage} />}</div>
        </div>
      )}

      {form.open && <PendudukForm key={form.row?.nik ?? "baru"} open initial={form.row} onClose={() => setForm({ open: false, row: null })} />}

      <Modal open={!!del} onClose={() => setDel(null)} title="Hapus data penduduk?">
        <p className="mb-4 text-sm text-ink-700">Data <b>{del?.nama}</b> ({del?.nik}) akan dihapus permanen. Penduduk yang memiliki riwayat permohonan surat tidak dapat dihapus.</p>
        {remove.error && <div className="mb-3"><Alert>{remove.error.message}</Alert></div>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDel(null)}>Batal</Button>
          <Button variant="danger" loading={remove.isPending} onClick={() => del && remove.mutate(del.nik)}>Hapus</Button>
        </div>
      </Modal>
    </div>
  );
}
