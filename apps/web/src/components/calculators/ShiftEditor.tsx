"use client";

import { useId } from "react";
import { Input } from "@/components/ui/Input";
import { SHIFT_DAYS, nextShift, readShiftRows, type ShiftDay, type ShiftRow } from "./shiftRows";

export function ShiftEditor({ value, onChange }: { value: string | number | undefined; onChange: (value: string) => void }) {
  const prefix = useId();
  const rows = readShiftRows(value);
  const available = nextShift(rows);
  const update = (index: number, patch: Partial<ShiftRow>) =>
    onChange(JSON.stringify(rows.map((row, i) => i === index ? { ...row, ...patch } : row)));

  return (
    <section aria-labelledby={`${prefix}-title`} className="flex flex-col gap-3 min-w-0">
      <h3 id={`${prefix}-title`} className="text-sm font-semibold text-slate-900">Weekly shifts</h3>
      <p className="text-xs text-slate-600">Enter one shift per working day. End times earlier than start times count as overnight shifts.</p>
      {rows.map((row, index) => (
        <fieldset key={index} data-testid="shift-row" className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <legend className="px-1 text-sm font-semibold text-slate-800">Shift {index + 1}</legend>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${prefix}-day-${index}`} className="text-sm font-medium text-slate-700">Day</label>
              <select id={`${prefix}-day-${index}`} aria-label={`Day for shift ${index + 1}`} value={row.day}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                onChange={e => update(index, { day: e.target.value as ShiftDay })}>
                {SHIFT_DAYS.map(day => <option key={day} value={day} disabled={rows.some((other, i) => i !== index && other.day === day)}>{day}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Start time" aria-label={`Start time for shift ${index + 1}`} type="time" step={60} required value={row.start} onChange={e => update(index, { start: e.target.value })} />
              <Input label="End time" aria-label={`End time for shift ${index + 1}`} type="time" step={60} required value={row.end} onChange={e => update(index, { end: e.target.value })} />
            </div>
            <Input label="Unpaid break (minutes)" aria-label={`Unpaid break for shift ${index + 1}`} type="number" inputMode="numeric" min={0} max={1440} step={1} required value={row.break_minutes}
              onChange={e => update(index, { break_minutes: e.target.value === "" ? "" : Number(e.target.value) })} />
            {rows.length > 1 && <button type="button" aria-label={`Remove shift ${index + 1}`} onClick={() => onChange(JSON.stringify(rows.filter((_, i) => i !== index)))}
              className="self-start rounded-md px-2 py-1 text-sm font-medium text-red-700 underline focus-visible:ring-2 focus-visible:ring-slate-900">Remove shift</button>}
          </div>
        </fieldset>
      ))}
      <button type="button" disabled={!available} className="rounded-lg border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={() => { if (available) onChange(JSON.stringify([...rows, available])); }}>
        Add shift
      </button>
    </section>
  );
}
