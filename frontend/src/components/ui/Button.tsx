import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "gold";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-river-700 text-white hover:bg-river-800 disabled:bg-river-300",
  gold: "bg-gold-500 text-ink-900 hover:bg-gold-400 disabled:opacity-60",
  secondary: "bg-white text-ink-900 ring-1 ring-inset ring-ink-200 hover:bg-ink-100 disabled:opacity-60",
  danger: "bg-red-700 text-white hover:bg-red-800 disabled:opacity-60",
  ghost: "text-river-700 hover:bg-river-50 disabled:opacity-60",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; loading?: boolean; size?: "sm" | "md" }

export function Button({ variant = "primary", loading, size = "md", className = "", children, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed ${
        size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-[15px]"
      } ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return <span role="status" aria-label="Memuat" className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}
