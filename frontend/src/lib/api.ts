import { supabase } from "./supabase";

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}) {
    super(message);
  }
}

interface Options { method?: string; body?: unknown; auth?: boolean; params?: Record<string, string | number | undefined | null> }

export async function api<T>(path: string, { method = "GET", body, auth = false, params }: Options = {}): Promise<T> {
  const qs = params
    ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])).toString()
    : "";
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new ApiError("Sesi login berakhir. Silakan masuk kembali.", 401);
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${qs === "?" ? "" : qs}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.", 0);
  }
  if (res.status === 204) return undefined as T;

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) await supabase.auth.signOut();
    const fields: Record<string, string> = {};
    for (const f of (json?.fields ?? []) as { field: string; message: string }[]) fields[f.field] = f.message;
    throw new ApiError(json?.detail ?? `Permintaan gagal (${res.status}).`, res.status, fields);
  }
  return json as T;
}
