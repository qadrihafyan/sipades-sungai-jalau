import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useInfo } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import type { Statistik } from "@/lib/types";

const LANGKAH = [
  ["Ajukan", "Isi NIK, pilih jenis surat, dan tulis keperluan. Anda mendapat nomor resi."],
  ["Diverifikasi", "Petugas memeriksa data dan berkas Anda di kantor desa."],
  ["Surat terbit", "Kepala Desa menandatangani dan surat diberi nomor resmi."],
  ["Ambil di loket", "Datang pada jam layanan, tunjukkan nomor resi."],
];

export function HomePage() {
  const nav = useNavigate();
  const info = useInfo();
  const stat = useQuery({ queryKey: ["stat"], queryFn: () => api<Statistik>("/api/public/statistik"), staleTime: 60_000 });
  const [kode, setKode] = useState("");

  function lacak(e: FormEvent) {
    e.preventDefault();
    if (kode.trim()) nav(`/lacak?kode=${encodeURIComponent(kode.trim())}`);
  }

  return (
    <>
      <section className="border-b border-ink-200 bg-gradient-to-br from-river-50 to-paper">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1.25fr_1fr] lg:py-16">
          <div>
            <p className="mb-3 inline-block rounded bg-gold-100 px-2.5 py-1 text-sm font-semibold text-gold-600">{info.data?.jam_layanan ?? "Senin - Jumat, 08.00 - 15.00 WIB"}</p>
            <h1 className="max-w-xl text-4xl font-bold leading-[1.1] text-river-900 sm:text-5xl">Urus surat desa dari rumah, ambil di loket tanpa antre.</h1>
            <p className="mt-4 max-w-lg text-lg text-ink-700">Ajukan surat keterangan untuk warga Desa Sungai Jalau, lalu pantau prosesnya dengan nomor resi.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/ajukan" className="inline-flex items-center rounded-md bg-gold-500 px-5 py-3 font-bold text-ink-900 hover:bg-gold-400">Ajukan surat</Link>
              <Link to="/lacak" className="inline-flex items-center rounded-md bg-white px-5 py-3 font-semibold text-river-800 ring-1 ring-inset ring-river-300 hover:bg-river-50">Lacak surat</Link>
            </div>
          </div>

          <form onSubmit={lacak} className="self-center rounded-xl bg-white p-6 shadow-card ring-1 ring-ink-100">
            <h2 className="text-xl font-bold">Sudah mengajukan?</h2>
            <p className="mb-4 mt-1 text-sm text-ink-500">Masukkan nomor resi atau NIK untuk melihat status surat Anda.</p>
            <label htmlFor="kode" className="sr-only">Nomor resi atau NIK</label>
            <input id="kode" value={kode} onChange={(e) => setKode(e.target.value)} placeholder="RESI-261203-A7K2"
              className="tabnum mb-3 block w-full rounded-md border border-ink-200 px-3 py-2.5 focus:border-river-500 focus:outline-none focus:ring-2 focus:ring-river-500/30" />
            <Button type="submit" className="w-full">Cek status</Button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <p className="tabnum text-ink-700" aria-live="polite">
          {stat.data ? (<><b>{stat.data.penduduk}</b> warga terdata · <b>{stat.data.permohonan}</b> permohonan masuk · <b>{stat.data.selesai}</b> surat sudah terbit</>) : "\u00A0"}
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-10">
        <h2 className="mb-5 text-2xl font-bold">Cara kerjanya</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LANGKAH.map(([judul, isi], i) => (
            <li key={judul} className="rounded-lg bg-white p-5 ring-1 ring-ink-100">
              <span className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-river-700 font-display font-bold text-white">{i + 1}</span>
              <h3 className="font-bold">{judul}</h3>
              <p className="mt-1 text-sm text-ink-700">{isi}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <h2 className="mb-5 text-2xl font-bold">Surat yang dilayani</h2>
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg bg-white ring-1 ring-ink-100">
          {(info.data?.jenis_surat ?? []).map((j) => (
            <li key={j.kode}>
              <Link to={`/ajukan?jenis=${j.kode}`} className="flex items-center justify-between px-5 py-4 hover:bg-river-50">
                <span className="font-semibold">{j.nama}</span>
                <span className="text-sm font-semibold text-river-700">Ajukan</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
