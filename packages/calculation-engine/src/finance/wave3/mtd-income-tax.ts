/**
 * When Making Tax Digital (MTD) for Income Tax starts for a sole trader or landlord.
 *
 * HMRC tests GROSS self-employment plus property income (before expenses) for
 * one tax year against that year's threshold. Passing the test in any phase
 * sets the start date, so the earliest phase passed is the answer. "Over" is
 * strict: income of exactly £30,000 does not pass the £30,000 test.
 */
export interface MtdPhase {
  income_tax_year: string;
  threshold_gbp: number;
  start_date: string;
  first_quarterly_deadline: string;
}

export interface MtdYearIncome {
  /** Undefined when the reader entered nothing for the year, so it is not tested. */
  self_employment?: number;
  property?: number;
}

export interface MtdResult {
  qualifying_income_2024_25: number;
  qualifying_income_2025_26: number;
  qualifying_income_2026_27: number;
  required: string;
  start_date: string;
  deciding_tax_year: string;
  first_quarterly_deadline: string;
  quarterly_updates_per_year: number;
  untested_years: string[];
}

function money(value: number | undefined, label: string): number {
  const n = value ?? 0;
  if (!Number.isFinite(n)) throw new Error(`${label} must be a valid number.`);
  if (n < 0) throw new Error(`${label} cannot be negative. Enter income before expenses.`);
  return n;
}

export function calculateMtdStart(
  years: Record<string, MtdYearIncome>,
  selfEmployedBusinesses: number,
  phases: MtdPhase[]
): MtdResult {
  if (!Number.isInteger(selfEmployedBusinesses) || selfEmployedBusinesses < 1 || selfEmployedBusinesses > 50) {
    throw new Error("Number of self-employed businesses must be a whole number from 1 to 50.");
  }

  const totals: Record<string, number> = {};
  const untested: string[] = [];
  let deciding: MtdPhase | undefined;

  for (const phase of phases) {
    const year = years[phase.income_tax_year] ?? {};
    const se = money(year.self_employment, `Self-employment income for ${phase.income_tax_year}`);
    const property = money(year.property, `Property income for ${phase.income_tax_year}`);
    totals[phase.income_tax_year] = se + property;
    if (year.self_employment === undefined && year.property === undefined) {
      untested.push(phase.income_tax_year);
    }
    if (!deciding && se + property > phase.threshold_gbp) deciding = phase;
  }

  if (untested.length === phases.length) {
    throw new Error("Enter your self-employment or property income for at least one tax year.");
  }

  const source = deciding ? years[deciding.income_tax_year] : undefined;
  const updates = source
    ? 4 * (((source.self_employment ?? 0) > 0 ? selfEmployedBusinesses : 0) + ((source.property ?? 0) > 0 ? 1 : 0))
    : 0;

  return {
    required: deciding ? "Yes" : "Not on these figures",
    start_date: deciding ? deciding.start_date : "None on these figures",
    deciding_tax_year: deciding ? deciding.income_tax_year : "None",
    first_quarterly_deadline: deciding ? deciding.first_quarterly_deadline : "None on these figures",
    quarterly_updates_per_year: updates,
    qualifying_income_2024_25: totals["2024/25"],
    qualifying_income_2025_26: totals["2025/26"],
    qualifying_income_2026_27: totals["2026/27"],
    untested_years: untested
  };
}
