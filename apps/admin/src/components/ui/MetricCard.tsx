import React from "react";
import { StatusBadge } from "./StatusBadge";

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  source?: string;
  statusBadge?: string;
  /**
   * Use for long, unbroken values such as host names or URLs. Renders the
   * value in a smaller monospace face that wraps at any character, so it
   * never overflows a narrow (two-column mobile) card.
   */
  longValue?: boolean;
}

export function MetricCard({ label, value, subtext, source, statusBadge, longValue = false }: MetricCardProps) {
  return (
    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between min-w-0">
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
          {statusBadge && (
            <span className="shrink-0">
              <StatusBadge status={statusBadge} size="sm" />
            </span>
          )}
        </div>
        <div
          className={
            longValue
              ? "mt-2 font-mono text-sm sm:text-base font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]"
              : "mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 break-words"
          }
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </div>
      </div>
      {(subtext || source) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-slate-500 min-w-0">
          {subtext && <span className="min-w-0 break-words">{subtext}</span>}
          {source && <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded max-w-full [overflow-wrap:anywhere]">{source}</span>}
        </div>
      )}
    </div>
  );
}
