import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Staf } from "@/lib/types";

interface AuthState { loading: boolean; session: Session | null; staf: Staf | null; error: string | null; signOut: () => Promise<void> }
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Bersihkan cache data admin hanya saat benar-benar keluar (bukan pada event INITIAL_SESSION tanpa sesi).
      if (event === "SIGNED_OUT") qc.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  // Profil staf divalidasi server: akun Supabase yang bukan perangkat desa ditolak (403).
  const me = useQuery({ queryKey: ["me", session?.user.id], queryFn: () => api<Staf>("/api/admin/me", { auth: true }), enabled: !!session, retry: false, staleTime: 5 * 60_000 });

  const value: AuthState = {
    loading: !ready || (!!session && me.isLoading),
    session,
    staf: me.data ?? null,
    error: me.error instanceof Error ? me.error.message : null,
    signOut: async () => { await supabase.auth.signOut(); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth harus di dalam AuthProvider");
  return v;
}
