"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";

export const money = (n: number) => `৳${n.toLocaleString("en-IN")}`;

export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] px-3.5 pt-1.5 pb-10 md:px-7">{children}</div>;
}

/** Renders a page's buttons in the top bar. */
export function HeaderActions({ children }: { children: React.ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => setTarget(document.getElementById("header-actions")), []);
  return target ? createPortal(children, target) : null;
}

const STAT_COLORS = { violet: "#6d5df6", blue: "#2a78d6", amber: "#e08a00", rose: "#e34968" };

export function Stats({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Stat({
  label,
  value,
  hint,
  color = "violet",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  color?: keyof typeof STAT_COLORS;
}) {
  return (
    <div className="sh-card relative grid content-start gap-0.5 overflow-hidden p-[18px]">
      <i className="absolute left-0 top-[18px] bottom-[18px] w-1 rounded-r" style={{ background: STAT_COLORS[color] }} />
      <span className="text-[12.5px] font-semibold text-muted-foreground">{label}</span>
      <strong className="truncate text-[28px] leading-tight">{value}</strong>
      {hint && <small className="text-muted-foreground">{hint}</small>}
    </div>
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3">{children}</div>;
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-muted-foreground focus-within:border-violet-400 sm:w-80">
      <Search className="h-4 w-4 shrink-0" />
      <input
        className="w-full border-0 bg-transparent text-sm text-foreground outline-none"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { key: T; label: string; count?: number }[];
}) {
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
      {items.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold ${
            value === t.key ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 opacity-70">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  className = "",
  children,
}: {
  title?: string;
  subtitle?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`sh-card p-5 ${className}`}>
      {title && (
        <div className="mb-3">
          <h2 className="m-0 text-[15.5px] font-bold text-foreground">{title}</h2>
          {subtitle && <p className="m-0 text-[12.5px] text-muted-foreground">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <i
      aria-hidden
      className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl font-extrabold not-italic"
      style={{ color: `hsl(${hue} 60% 32%)`, background: `hsl(${hue} 85% 92%)` }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </i>
  );
}

const PILL = {
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
};

export function Pill({ color, children }: { color: keyof typeof PILL; children: React.ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${PILL[color]}`}>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="sh-card border-dashed py-16 text-center text-muted-foreground">{children}</div>;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="sh-card h-20 animate-pulse" />
      ))}
    </div>
  );
}
