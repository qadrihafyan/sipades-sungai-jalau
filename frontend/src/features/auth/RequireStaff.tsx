import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "@/components/ui/Button";
import { useAuth } from "./AuthProvider";

export function RequireStaff() {
  const { loading, session, staf } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center text-river-700"><Spinner className="h-8 w-8" /></div>;
  if (!session || !staf) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}
