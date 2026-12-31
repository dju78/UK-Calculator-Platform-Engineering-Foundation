/**
 * Presentation-only composition of returned engine values. Never fills gaps
 * with illustrative data or recalculates a tax, interest, or repayment rule.
 * If a valid comparison cannot be made, the standard result rows remain.
 */
export function ResultComposition({
  calculatorId,
  outputs,
}: {
  calculatorId: string;
  outputs: Record<string, unknown>;
}) {
  let parts: { label: string; amount: number }[];
  let title: string;
  if (calculatorId === "TAX-003") {
    const gross = outputs.gross_annual;
    const net = outputs.net_annual;
    if (typeof gross !== "number" || typeof net !== "number" || !Number.isFinite(gross) || !Number.isFinite(net) || gross <= 0 || net < 0 || net > gross) return null;
    parts = [{ label: "Pay retained", amount: net }, { label: "Deductions", amount: gross - net }];
    title = "Annual pay composition";
  } else if (calculatorId === "PRO-001") {
    const loan = outputs.loan;
    const interest = outputs.total_interest;
    if (typeof loan !== "number" || typeof interest !== "number" || !Number.isFinite(loan) || !Number.isFinite(interest) || loan <= 0 || interest < 0) return null;
    parts = [{ label: "Original principal", amount: loan }, { label: "Projected interest", amount: interest }];
    title = "Principal and interest composition";
  } else {
    return null;
  }
  const total = parts.reduce((sum, part) => sum + part.amount, 0);
  if (!Number.isFinite(total) || total <= 0) return null;
  const percent = (value: number) => (100 * value / total).toFixed(1);
  return (
    <section className="uk-composition" aria-label={title}>
      <h3 className="font-bold text-slate-900">{title}</h3>
      <div className="uk-composition-track" aria-hidden="true">
        {parts.map((part, index) => <div key={part.label} className={index === 0 ? "uk-composition-positive" : "uk-composition-secondary"} style={{ width: `${100 * part.amount / total}%` }} />)}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-sm text-slate-700">
        {parts.map((part, index) => <li key={part.label} className="flex items-center gap-2"><span aria-hidden="true" className={`uk-composition-key ${index === 0 ? "uk-composition-positive" : "uk-composition-secondary"}`} /><span>{part.label}: <strong>{percent(part.amount)}%</strong></span></li>)}
      </ul>
      {calculatorId === "PRO-001" && <p className="mt-2 text-xs text-slate-600">This compares the original loan with estimated interest; it is not an amortisation schedule.</p>}
    </section>
  );
}
