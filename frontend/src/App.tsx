import { Link, Route, Routes } from "react-router-dom";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { CetakSuratPage } from "@/features/admin/CetakSuratPage";
import { DashboardPage } from "@/features/admin/DashboardPage";
import { PendudukPage } from "@/features/admin/PendudukPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { RequireStaff } from "@/features/auth/RequireStaff";
import { AjukanPage } from "@/features/public/AjukanPage";
import { HomePage } from "@/features/public/HomePage";
import { LacakPage } from "@/features/public/LacakPage";

function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
        <Link to="/" className="mt-3 inline-block font-semibold text-river-700 underline">Kembali ke beranda</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="ajukan" element={<AjukanPage />} />
        <Route path="lacak" element={<LacakPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="admin/login" element={<LoginPage />} />
      <Route path="admin" element={<RequireStaff />}>
        <Route path="cetak/:id" element={<CetakSuratPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="penduduk" element={<PendudukPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
