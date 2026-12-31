/**
 * Trading allowance versus actual expenses.
 *
 * Gross trading income at or below the allowance is covered in full. Above it
 * the trader may deduct the allowance INSTEAD of actual expenses, never both,
 * and the allowance cannot create a loss.
 */
export interface TradingAllowanceRule {
  allowance_gbp: number;
  register_by: string;
  status: string;
}

export interface TradingAllowanceResult {
  trading_allowance: number;
  taxable_using_allowance: number | null;
  taxable_using_expenses: number;
  loss_using_expenses: number;
  lower_taxable_profit: number;
  lower_method: string;
  difference_between_methods: number | null;
  tell_hmrc: string;
  register_by: string;
}

function money(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a valid number.`);
  if (value < 0) throw new Error(`${label} cannot be negative.`);
  return value;
}

export function compareTradingAllowance(
  grossIncome: number,
  expenses: number,
  allowanceAvailable: boolean,
  rule: TradingAllowanceRule
): TradingAllowanceResult {
  const gross = money(grossIncome, "Trading income");
  const costs = money(expenses, "Allowable expenses");

  const usingExpenses = Math.max(0, gross - costs);
  const loss = Math.max(0, costs - gross);
  const usingAllowance = allowanceAvailable ? Math.max(0, gross - rule.allowance_gbp) : null;

  let method: string;
  if (usingAllowance === null) method = "Actual expenses (allowance not available)";
  else if (loss > 0) method = "Actual expenses (records a loss)";
  else if (usingAllowance < usingExpenses) method = "Trading allowance";
  else if (usingAllowance > usingExpenses) method = "Actual expenses";
  else method = "Both give the same profit";

  // Where the allowance is unavailable there is no exempt slice to rely on, so
  // any trading income at all has to be reported.
  const mustTell = allowanceAvailable ? gross > rule.allowance_gbp : gross > 0;

  return {
    trading_allowance: rule.allowance_gbp,
    taxable_using_allowance: usingAllowance,
    taxable_using_expenses: usingExpenses,
    loss_using_expenses: loss,
    lower_taxable_profit: usingAllowance === null ? usingExpenses : Math.min(usingAllowance, usingExpenses),
    lower_method: method,
    difference_between_methods: usingAllowance === null ? null : Math.abs(usingAllowance - usingExpenses),
    tell_hmrc: mustTell ? "Yes" : "Not usually for this income alone",
    register_by: mustTell ? rule.register_by : "Not usually needed"
  };
}
