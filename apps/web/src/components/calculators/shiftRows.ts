/** UI representation of a one-week time card, shared by editing, validation and export. */
export const SHIFT_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type ShiftDay = typeof SHIFT_DAYS[number];
export type ShiftRow = { day: ShiftDay; start: string; end: string; break_minutes: number | "" };

export function readShiftRows(value: string | number | undefined): ShiftRow[] {
  if (typeof value !== "string") return [];
  try {
    const rows: unknown = JSON.parse(value);
    return Array.isArray(rows) && rows.every(row => row && typeof row === "object") ? rows as ShiftRow[] : [];
  } catch {
    return [];
  }
}

export function nextShift(rows: ShiftRow[]): ShiftRow | undefined {
  const day = SHIFT_DAYS.find(day => !rows.some(row => row.day === day));
  return day ? { day, start: "09:00", end: "17:00", break_minutes: 30 } : undefined;
}

function timeMinutes(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Enter valid start and end times.");
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function validateShiftRows(rows: ShiftRow[]): Array<Omit<ShiftRow, "break_minutes"> & { break_minutes: number }> {
  if (rows.length < 1 || rows.length > 7) throw new Error("Enter between one and seven shifts for the week.");
  const seen = new Set<ShiftDay>();
  return rows.map(row => {
    if (!SHIFT_DAYS.includes(row.day) || seen.has(row.day)) throw new Error("Choose a different day for each shift.");
    seen.add(row.day);
    const start = timeMinutes(row.start);
    const end = timeMinutes(row.end);
    const duration = end < start ? end + 1440 - start : end - start;
    if (row.break_minutes === "" || !Number.isInteger(row.break_minutes) || row.break_minutes < 0) {
      throw new Error(`${row.day}: enter a non-negative whole number of break minutes.`);
    }
    if (row.break_minutes > duration) throw new Error(`${row.day}: the break is longer than the shift.`);
    return { ...row, break_minutes: row.break_minutes };
  });
}

export function formatShiftRows(value: string): string {
  return readShiftRows(value).map(row => `${row.day}: ${row.start}–${row.end} (${row.break_minutes} min unpaid break)`).join("; ");
}
