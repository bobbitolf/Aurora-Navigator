import type { ReactNode } from "react";
import clsx from "clsx";

export function StatCard({
  label,
  value,
  hint,
  accent = "green",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  accent?: "green" | "purple" | "blue" | "pink" | "amber";
}) {
  const accentClass = {
    green: "text-aurora-green",
    purple: "text-aurora-purple",
    blue: "text-aurora-blue",
    pink: "text-aurora-pink",
    amber: "text-amber-400",
  }[accent];
  return (
    <div className="stat-card">
      <div className="text-xs font-semibold uppercase tracking-wider text-frost">
        {label}
      </div>
      <div className={clsx("mt-2 font-display text-3xl font-bold", accentClass)}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs text-frost">{hint}</div> : null}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?:
    | "neutral"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "purple"
    | "muted";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-white/10 text-snow",
    success: "bg-emerald-500/15 text-emerald-300",
    warning: "bg-amber-500/15 text-amber-300",
    danger: "bg-red-500/15 text-red-300",
    info: "bg-sky-500/15 text-sky-300",
    purple: "bg-aurora-purple/15 text-aurora-purple",
    muted: "bg-white/5 text-frost",
  };
  return <span className={clsx("badge", tones[tone])}>{children}</span>;
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-card-strong flex flex-col items-center gap-3 p-12 text-center">
      <div className="font-display text-lg font-semibold text-snow">{title}</div>
      {hint ? <div className="max-w-md text-sm text-frost">{hint}</div> : null}
      {action}
    </div>
  );
}

export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <div
      className="animate-spin rounded-full border-2 border-aurora-green border-t-transparent"
      style={{ width: size, height: size }}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-snow">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-frost">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export function DataTable<T>({
  rows,
  columns,
  emptyText = "No data yet",
  rowKey,
}: {
  rows: T[];
  columns: { header: ReactNode; cell: (row: T) => ReactNode; className?: string }[];
  emptyText?: string;
  rowKey: (row: T) => string;
}) {
  if (rows.length === 0) {
    return (
      <div className="glass-card-strong p-10 text-center text-sm text-frost">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="glass-card-strong overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-frost">
            <tr>
              {columns.map((c, i) => (
                <th key={i} className={clsx("px-4 py-3 font-semibold", c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="table-row hover:bg-white/[0.02]">
                {columns.map((c, i) => (
                  <td key={i} className={clsx("px-4 py-3", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
