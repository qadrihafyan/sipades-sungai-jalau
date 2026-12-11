import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, Outlet } from "react-router-dom";
import { api } from "@/lib/api";
import type { InfoDesa } from "@/lib/types";

export const useInfo = () => useQuery({ queryKey: ["info"], queryFn: () => api<InfoDesa>("/api/public/info"), staleTime: 10 * 60_000 });

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-semibold ${isActive ? "bg-white/15 text-white" : "text-river-100 hover:bg-white/10"}`;

export function PublicLayout() {
  const { data } = useInfo();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-river-800 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex items-center gap-3">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-md bg-gold-500 font-display text-lg font-bold text-ink-900">SJ</span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold">SIPADES Sungai Jalau</span>
              <span className="block text-xs text-river-100">Layanan surat desa daring</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1" aria-label="Menu utama">
            <NavLink to="/ajukan" className={link}>Ajukan surat</NavLink>
            <NavLink to="/lacak" className={link}>Lacak surat</NavLink>
            <Link to="/admin" className="ml-1 rounded-md bg-gold-500 px-3 py-2 text-sm font-bold text-ink-900 hover:bg-gold-400">Perangkat desa</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-ink-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-6 text-sm text-ink-500">
          <p className="font-semibold text-ink-700">Kantor Kepala Desa {data?.nama_desa ?? "Sungai Jalau"}</p>
          <p>{data ? `Kec. ${data.kecamatan}, Kab. ${data.kabupaten}, ${data.provinsi}` : "Kampar Utara, Kampar, Riau"} · {data?.jam_layanan ?? ""}</p>
        </div>
      </footer>
    </div>
  );
}
