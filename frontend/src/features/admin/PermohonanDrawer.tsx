import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button, Spinner } from "@/components/ui/Button";
import { Alert, StatusBadge } from "@/components/ui/Feedback";
import { Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { STATUS_STYLE } from "@/lib/constants";
import { tanggalWaktu } from "@/lib/format";
import type { PermohonanDetail, Status } from "@/lib/types";

const ACTION_LABEL: Record<Status, string> = { Menunggu: "Kembalikan ke Menunggu", Diproses: "Proses berkas", Selesai: "Terbitkan surat", Ditolak: "Tolak" };

export function PermohonanDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const detail = useQuery({ queryKey: ["permohonan", id], queryFn: () => api<PermohonanDetail>(`/api/admin/permohonan/${id}`, { auth: true }), enabled: !!id });
  const [ke, setKe] = useState<Status | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => { setKe(null); setNote(""); }, [id]);

  const update = useMutation({
    mutationFn: () => api<PermohonanDetail>(`/api/admin/permohonan/${id}/status`, { method: "POST", auth: true, body: { status: ke, keterangan: note } }),
    onSuccess: (d) => {
      qc.setQueryData(["permohonan", id], d);
      qc.invalidateQueries({ queryKey: ["permohonan"] });
      qc.invalidateQueries({ queryKey: ["ringkasan"] });
      qc.invalidateQueries({ queryKey: ["stat"] });
      setKe(null); setNote("");
    },
  });

  const d = detail.data;
  const needNote = ke === "Ditolak";
  const canSubmit = !!ke && (!needNote || note.trim().length > 0);

  return (
    <Modal open={!!id} onClose={onClose} title="Detail permohonan" side>
      {detail.isLoading && <Spinner className="h-7 w-7" />}
      {detail.error && <Alert>{detail.error.message}</Alert>}
      {d && (
        <div className="space-y-6">
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="tabnum font-display text-2xl font-bold">{d.no_resi}</p>
              <StatusBadge status={d.status} />
            </div>
            {d.no_surat_resmi && <p className="mt-1 text-sm">Nomor surat: <b className="tabnum">{d.no_surat_resmi}</b></p>}
          </div>

          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
            <dt className="text-ink-500">Pemohon</dt><dd className="font-semibold">{d.nama}</dd>
            <dt className="text-ink-500">NIK</dt><dd className="tabnum">{d.nik}</dd>
            <dt className="text-ink-500">Dusun</dt><dd>{d.dusun}</dd>
            <dt className="text-ink-500">No. HP</dt><dd className="tabnum"><a className="text-river-700 underline" href={`tel:${d.no_hp}`}>{d.no_hp}</a></dd>
            <dt className="text-ink-500">Jenis surat</dt><dd>{d.jenis_surat}</dd>
            <dt className="text-ink-500">Keperluan</dt><dd>{d.keperluan}</dd>
            <dt className="text-ink-500">Diajukan</dt><dd>{tanggalWaktu(d.tanggal_pengajuan)}</dd>
          </dl>

          {d.status === "Selesai" ? (
            <a href={`/admin/cetak/${d.id}?print=1`} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center rounded-md bg-river-700 px-4 py-2.5 font-semibold text-white hover:bg-river-800">Cetak surat</a>
          ) : d.transisi_berikut.length > 0 ? (
            <section aria-labelledby="ubah">
              <h3 id="ubah" className="mb-2 text-base font-bold">Tindakan</h3>
              <div className="mb-3 flex flex-wrap gap-2">
                {d.transisi_berikut.map((s) => (
                  <button key={s} type="button" aria-pressed={ke === s} onClick={() => setKe(s)}
                    className={`rounded-md px-3 py-2 text-sm font-semibold ring-1 ring-inset ${ke === s ? "bg-river-700 text-white ring-river-700" : "bg-white text-ink-900 ring-ink-200 hover:bg-river-50"}`}>
                    {ACTION_LABEL[s]}
                  </button>
                ))}
              </div>
              {ke && <p className="mb-3 text-sm text-ink-500">{STATUS_STYLE[ke].hint}</p>}
              <Textarea label={needNote ? "Alasan penolakan (wajib)" : "Catatan untuk pemohon (opsional)"} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
                hint="Catatan ini tampil di halaman lacak warga." />
              {update.error && <div className="mt-3"><Alert>{update.error.message}</Alert></div>}
              <Button className="mt-3 w-full" variant={ke === "Ditolak" ? "danger" : "primary"} disabled={!canSubmit} loading={update.isPending} onClick={() => update.mutate()}>
                {ke ? ACTION_LABEL[ke] : "Pilih tindakan"}
              </Button>
            </section>
          ) : null}

          <section>
            <h3 className="mb-3 text-base font-bold">Riwayat</h3>
            {d.riwayat.length === 0 ? <p className="text-sm text-ink-500">Belum ada perubahan status.</p> : (
              <ol className="space-y-3 border-l-2 border-ink-200 pl-4">
                {d.riwayat.map((r, i) => (
                  <li key={i} className="relative text-sm">
                    <span className={`absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full ${STATUS_STYLE[r.ke].dot}`} />
                    <p><b>{r.dari ?? "Baru"} → {r.ke}</b> <span className="text-ink-500">· {tanggalWaktu(r.waktu)}</span></p>
                    {r.keterangan && <p className="text-ink-700">{r.keterangan}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}
