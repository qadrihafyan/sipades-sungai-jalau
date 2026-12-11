import type { ReactNode } from "react";
import type { Status } from "@/lib/types";
import { STATUS_STYLE } from "@/lib/constants";

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const t = { error: "border-red-300 bg-red-50 text-red-900", success: "border-emerald-300 bg-emerald-50 text-emerald-900", info: "border-sky-300 bg-sky-50 text-sky-900" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${t}`}>{children}</div>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink-200 bg-white px-6 py-10 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-ink-500">{children}</div>}
    </div>
  );
}

export function Pagination({ page, perPage, total, onChange }: { page: number; perPage: number; total: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (total <= perPage) return <p className="text-sm text-ink-500">{total} data</p>;
  const from = (page - 1) * perPage + 1, to = Math.min(total, page * perPage);
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-ink-500 tabnum">{from}–{to} dari {total}</span>
      <div className="flex gap-2">
        <button className="rounded-md px-3 py-1.5 ring-1 ring-ink-200 hover:bg-ink-100 disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)}>Sebelumnya</button>
        <button className="rounded-md px-3 py-1.5 ring-1 ring-ink-200 hover:bg-ink-100 disabled:opacity-40" disabled={page >= pages} onClick={() => onChange(page + 1)}>Berikutnya</button>
      </div>
    </div>
  );
}
