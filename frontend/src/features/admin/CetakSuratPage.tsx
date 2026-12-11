import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button, Spinner } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { api } from "@/lib/api";
import { tanggal } from "@/lib/format";
import type { DataCetak } from "@/lib/types";

export function CetakSuratPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const q = useQuery({ queryKey: ["cetak", id], queryFn: () => api<DataCetak>(`/api/admin/permohonan/${id}/cetak`, { auth: true }), retry: false });

  useEffect(() => {
    if (q.data && params.get("print") === "1") { const t = setTimeout(() => window.print(), 400); return () => clearTimeout(t); }
  }, [q.data, params]);

  if (q.isLoading) return <div className="p-10 text-river-700"><Spinner className="h-7 w-7" /></div>;
  if (q.error || !q.data) return <div className="mx-auto max-w-lg p-6"><Alert>{q.error?.message ?? "Data tidak tersedia."}</Alert><Link to="/admin" className="mt-3 inline-block text-river-700 underline">← Kembali</Link></div>;

  const { surat: s, penduduk: p, desa } = q.data;
  const rows: [string, string][] = [
    ["Nama Lengkap", p.nama], ["NIK", p.nik], ["No. Kartu Keluarga", p.no_kk],
    ["Tempat/Tgl Lahir", `${p.tempat_lahir}, ${tanggal(p.tanggal_lahir)}`], ["Jenis Kelamin", p.jenis_kelamin],
    ["Agama", p.agama], ["Pekerjaan", p.pekerjaan], ["Alamat", `${p.alamat} (${p.dusun})`],
  ];

  return (
    <div className="min-h-screen bg-ink-100 p-4 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between">
        <Link to="/admin" className="text-sm font-semibold text-river-700">← Kembali ke panel</Link>
        <Button onClick={() => window.print()}>Cetak</Button>
      </div>
      <article className="surat-wrap surat-sheet mx-auto max-w-[210mm] bg-white p-[20mm] shadow-card">
        <header className="mb-5 border-b-[3px] border-double border-black pb-2 text-center">
          <p className="font-bold uppercase">Pemerintah Kabupaten {desa.kabupaten}</p>
          <p className="font-bold uppercase">Kecamatan {desa.kecamatan}</p>
          <p className="text-[16pt] font-bold uppercase">Kantor Kepala Desa {desa.nama_desa}</p>
          <p className="text-[10pt]">Alamat: {desa.alamat}</p>
        </header>

        <h1 className="mt-5 text-center font-bold uppercase underline" style={{ fontFamily: "inherit", fontSize: "13pt" }}>{s.jenis_surat}</h1>
        <p className="mb-6 text-center">Nomor: {s.no_surat_resmi}</p>

        <p>Yang bertanda tangan di bawah ini Kepala Desa {desa.nama_desa}, Kecamatan {desa.kecamatan}, Kabupaten {desa.kabupaten}, menerangkan dengan sebenarnya bahwa:</p>
        <table className="my-4 ml-8">
          <tbody>{rows.map(([k, v]) => (
            <tr key={k} className="align-top"><td className="w-44 py-0.5 pr-2">{k}</td><td className="py-0.5">: {k === "Nama Lengkap" ? <b>{v}</b> : v}</td></tr>
          ))}</tbody>
        </table>
        <p>Adalah benar warga penduduk Desa {desa.nama_desa}, Kecamatan {desa.kecamatan}, Kabupaten {desa.kabupaten}. Surat keterangan ini diberikan kepada yang bersangkutan untuk keperluan: <b>{s.keperluan}</b>.</p>
        <p className="mt-2">Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>

        <div className="ml-auto mt-10 w-[75mm] text-center">
          <p>{desa.nama_desa}, {tanggal(s.tanggal_selesai ?? s.tanggal_pengajuan)}</p>
          <p>Kepala Desa {desa.nama_desa}</p>
          <div className="h-20" />
          <p className="font-bold uppercase underline">{desa.nama_kades}</p>
        </div>
      </article>
    </div>
  );
}
