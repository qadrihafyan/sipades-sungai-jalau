import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { Button } from "@/components/ui/Button";

const item = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${isActive ? "bg-river-700 text-white" : "text-ink-700 hover:bg-river-50"}`;

export function AdminLayout() {
  const { staf, signOut } = useAuth();
  return (
    <div className="no-print-shell min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="no-print border-b border-ink-200 bg-white lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:py-5">
          <div>
            <p className="font-display text-lg font-bold text-river-800">SIPADES</p>
            <p className="text-xs text-ink-500">Desa Sungai Jalau</p>
          </div>
          <nav className="flex gap-1 lg:mt-6 lg:flex-col" aria-label="Menu admin">
            <NavLink to="/admin" end className={item}>Permohonan surat</NavLink>
            <NavLink to="/admin/penduduk" className={item}>Data penduduk</NavLink>
          </nav>
        </div>
        <div className="hidden border-t border-ink-100 p-4 lg:block">
          <p className="text-sm font-semibold">{staf?.nama_lengkap}</p>
          <p className="mb-3 text-xs text-ink-500">{staf?.jabatan}</p>
          <Button variant="secondary" size="sm" className="w-full" onClick={signOut}>Keluar</Button>
        </div>
      </aside>
      <div>
        <div className="no-print flex items-center justify-between border-b border-ink-200 bg-white px-4 py-2 text-sm lg:hidden">
          <span>{staf?.nama_lengkap}</span>
          <button className="font-semibold text-river-700" onClick={signOut}>Keluar</button>
        </div>
        <main className="mx-auto max-w-6xl p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
