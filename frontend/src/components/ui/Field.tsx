import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";

const base =
  "block w-full rounded-md border bg-white px-3 py-2.5 text-[15px] text-ink-900 placeholder:text-ink-300 focus:border-river-500 focus:outline-none focus:ring-2 focus:ring-river-500/30 disabled:bg-ink-100";

interface Common { label: string; error?: string; hint?: string }

function Wrap({ id, label, error, hint, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-ink-700">{label}</label>
      {children}
      {error ? <p id={`${id}-err`} className="mt-1 text-sm font-medium text-red-700">{error}</p>
             : hint ? <p className="mt-1 text-sm text-ink-500">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, error, hint, className = "", ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}
        {...rest} className={`${base} ${error ? "border-red-500" : "border-ink-200"} ${className}`} />
    </Wrap>
  );
}

export function Select({ label, error, hint, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <select id={id} aria-invalid={!!error} {...rest} className={`${base} ${error ? "border-red-500" : "border-ink-200"}`}>{children}</select>
    </Wrap>
  );
}

export function Textarea({ label, error, hint, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <textarea id={id} aria-invalid={!!error} {...rest} className={`${base} min-h-[96px] ${error ? "border-red-500" : "border-ink-200"}`} />
    </Wrap>
  );
}
