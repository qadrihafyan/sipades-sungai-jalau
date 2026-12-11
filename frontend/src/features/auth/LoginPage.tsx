import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Feedback";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

export function LoginPage() {
  const { staf, session, error: authError, signOut } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/admin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (staf) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError("Email atau kata sandi salah.");
    else nav(from, { replace: true });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-river-800 p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <svg aria-hidden className="absolute inset-0 h-full w-full opacity-[.14]" viewBox="0 0 600 800" preserveAspectRatio="none">
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M-20 ${120 + i * 80} C 120 ${60 + i * 80}, 220 ${190 + i * 80}, 340 ${120 + i * 80} S 560 ${60 + i * 80}, 640 ${130 + i * 80}`} fill="none" stroke="#fff" strokeWidth="2" />
          ))}
        </svg>
        <p className="relative font-display text-4xl font-bold leading-tight">Panel perangkat<br />Desa Sungai Jalau</p>
        <p className="relative mt-3 max-w-sm text-river-100">Verifikasi permohonan surat, kelola data penduduk, dan terbitkan surat resmi.</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Masuk</h1>
            <p className="text-sm text-ink-500">Khusus perangkat desa.</p>
          </div>
          {!supabaseConfigured && <Alert tone="info">Variabel VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi (lihat frontend/.env.example).</Alert>}
          {session && authError && (
            <Alert>{authError} <button type="button" className="font-semibold underline" onClick={signOut}>Keluar</button></Alert>
          )}
          {error && <Alert>{error}</Alert>}
          <Input label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Kata sandi" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Masuk ke panel</Button>
          <p className="text-center text-sm"><Link to="/" className="text-river-700 hover:underline">← Kembali ke halaman warga</Link></p>
        </form>
      </main>
    </div>
  );
}
