// src/ui/primitives.tsx — the few building blocks every screen uses.
import React, { useEffect } from "react";
import { Loader2, X } from "lucide-react";

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");
export { cx };

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "soft";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
};

export function Button({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  const v = {
    primary: "bg-brand-600 text-snow hover:bg-brand-500 shadow-sm shadow-brand-600/20",
    secondary: "bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    danger: "bg-white text-red-600 border border-red-200 hover:bg-red-50",
    soft: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100",
  }[variant];
  const s = { sm: "h-8 px-3 text-xs gap-1.5 rounded-lg", md: "h-10 px-4 text-sm gap-2 rounded-xl", lg: "h-12 px-6 text-base gap-2 rounded-2xl" }[size];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center font-semibold transition-colors select-none disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap", v, s, className)}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...rest}
      title={label}
      aria-label={label}
      className={cx("inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40", className)}
    >
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx("bg-white border border-slate-200/80 rounded-2xl shadow-soft", className)}>
      {children}
    </div>
  );
}

export function Badge({ tone = "slate", className, children }: { tone?: "slate" | "indigo" | "emerald" | "amber" | "red" | "violet"; className?: string; children: React.ReactNode }) {
  const t = {
    slate: "bg-slate-100 text-slate-600",
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    violet: "bg-violet-50 text-violet-700",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold", t, className)}>{children}</span>;
}

const GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-rose-500",
  "from-rose-500 to-violet-500",
  "from-teal-500 to-sky-500",
];

/** Initials on a gradient picked from the name (no photos: it's anonymous). */
export function Avatar({ name, size = 40, emoji, className }: { name: string; size?: number; emoji?: string; className?: string }) {
  const clean = (name || "?").replace(/[^\p{L}\p{N} ]/gu, "").trim() || "?";
  const initials = clean
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  let h = 0;
  for (const ch of name || "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div
      className={cx("rounded-full bg-gradient-to-br text-white font-bold flex items-center justify-center flex-shrink-0 select-none", GRADIENTS[h % GRADIENTS.length], className)}
      style={{ width: size, height: size, fontSize: size * (emoji ? 0.5 : 0.38) }}
    >
      {emoji || initials}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-sm font-bold text-slate-900">{children}</h2>
      {action}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[] }) {
  return (
    <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "px-3 h-8 rounded-lg text-xs font-semibold transition-colors",
            value === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx("relative w-11 h-6 rounded-full transition-colors flex-shrink-0 disabled:opacity-40", checked ? "bg-indigo-600" : "bg-slate-300")}
    >
      <span className={cx("absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-slate-950 shadow transition-transform", checked && "translate-x-5")} />
    </button>
  );
}

/** A centered dialog on desktop, a bottom sheet on phones. */
export function Dialog({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault(); // done: Android's back button asks (lib/native.ts)
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/40 dark:bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className={cx("bg-white w-full md:w-auto rounded-t-3xl md:rounded-3xl shadow-lift max-h-[90vh] flex flex-col animate-fade-up", wide ? "md:min-w-[36rem] md:max-w-2xl" : "md:min-w-[24rem] md:max-w-md")}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center gap-2 px-5 pt-5 pb-3">
            <h2 className="font-bold text-lg text-slate-900 mr-auto">{title}</h2>
            <IconButton label="Close" onClick={onClose} className="-mr-2">
              <X className="w-5 h-5" />
            </IconButton>
          </div>
        )}
        <div className="px-5 pb-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-slate-100 flex gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  );
}
