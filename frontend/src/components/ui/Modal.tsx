import { useEffect, useRef, type ReactNode } from "react";

interface Props { open: boolean; title: string; onClose: () => void; children: ReactNode; side?: boolean; wide?: boolean }

/** Dialog aksesibel (fokus awal, Esc menutup, klik latar menutup). `side` = panel samping. */
export function Modal({ open, title, onClose, children, side, wide }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={`no-print fixed inset-0 z-40 flex bg-ink-900/50 ${side ? "justify-end" : "items-center justify-center p-4"}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={side ? "h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl"
                        : `max-h-[92vh] w-full overflow-y-auto rounded-xl bg-white shadow-2xl ${wide ? "max-w-3xl" : "max-w-md"}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-100 bg-white px-5 py-3.5">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Tutup" className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100">✕</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
