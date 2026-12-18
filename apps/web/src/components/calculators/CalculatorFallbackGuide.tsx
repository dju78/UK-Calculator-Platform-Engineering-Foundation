import Link from "next/link";
import { mappings } from "./registry";
import { categoryPath, getCategoryDetails } from "@/lib/site";

interface FallbackFaq {
  question: string;
  answer: string;
}

interface PriorityFallbackContent {
  title: string;
  summary: string;
  methodology: string;
  keyPoints: string[];
  faqs: FallbackFaq[];
}

const PRIORITY_FALLBACK_CONTENT: Record<string, PriorityFallbackContent> = {
  "FIN-002": {
    title: "How UK personal loan repayments are calculated",
    summary:
      "Unsecured personal loans in the UK are normally repaid in fixed monthly instalments combining capital and interest, calculated using standard amortising annuity maths.",
    methodology:
      "Lenders quote a Representative APR (Annual Percentage Rate) under FCA Consumer Credit rules, which reflects both the annual interest rate and any mandatory arrangement fees. Each monthly repayment first covers the interest accrued on the remaining loan balance for that month, and the remainder reduces the principal balance. Early in the loan term, a larger share of each payment goes towards interest; over time, more goes towards repaying the principal.",
    keyPoints: [
      "Representative APR must be offered to at least 51% of successful applicants under UK FCA rules; individual rates depend on credit history and loan size.",
      "Loans between £7,500 and £15,000 often carry the lowest headline APRs compared with smaller borrowing amounts.",
      "Under the Consumer Credit Act, borrowers generally have the right to make partial or full early repayments, though lenders may charge up to 1–2 months' interest as an early settlement fee depending on remaining term.",
      "This calculator models fixed-rate monthly amortisation for illustrative budgeting and does not constitute credit broking or regulated financial advice.",
    ],
    faqs: [
      {
        question: "What is the difference between interest rate and Representative APR?",
        answer:
          "The interest rate (or nominal rate) measures the annual cost of borrowing the principal alone. The Annual Percentage Rate (APR) is a standardised UK measure that includes the interest rate plus any compulsory arrangement or administration fees, making it easier to compare offers across lenders.",
      },
      {
        question: "Does a longer loan term reduce my total cost?",
        answer:
          "No. Extending the repayment term lowers your monthly payment, which can help monthly cash flow, but because interest is charged for more months, the total interest payable over the life of the loan increases.",
      },
      {
        question: "Can I overpay or settle a UK personal loan early?",
        answer:
          "Most UK unsecured personal loans allow early settlement or overpayments under the Consumer Credit Act 1974 (as amended). Lenders can usually charge up to 28 days' interest (or 58 days' interest if more than 12 months remain on the agreement) on the amount settled early.",
      },
    ],
  },
  "AUT-003": {
    title: "How PCP car finance and balloon payments work",
    summary:
      "Personal Contract Purchase (PCP) splits a vehicle's cost into an upfront deposit, fixed monthly payments covering depreciation plus interest, and an optional final balloon payment (Guaranteed Future Value).",
    methodology:
      "Unlike a standard Hire Purchase (HP) loan where you pay off the full vehicle price, PCP defers a substantial portion of the vehicle's value to the end of the agreement as the Guaranteed Future Value (GFV) or balloon payment. Your monthly payments cover the difference between the amount financed (vehicle price minus deposit) and the GFV, plus interest charged on the entire financed balance throughout the term—including the deferred balloon amount.",
    keyPoints: [
      "At the end of a PCP term you have three options: pay the optional final balloon payment to own the car outright, hand the car back with nothing further to pay (subject to condition and mileage limits), or part-exchange using any positive equity towards a new deal.",
      "Exceeding the contracted annual mileage triggers a pence-per-mile excess mileage charge if you return the vehicle rather than buying it.",
      "Interest on a PCP agreement accrues on the full amount borrowed (vehicle price minus deposit), not only the depreciation portion, which can increase total interest compared with an equivalent-rate personal loan.",
      "Under UK Consumer Credit rules, voluntary termination is normally available once 50% of the total amount payable (including the balloon payment and fees) has been repaid.",
    ],
    faqs: [
      {
        question: "What is the Guaranteed Future Value (GFV) or balloon payment?",
        answer:
          "The GFV is the finance company's estimate of what the vehicle will be worth at the end of the PCP contract based on your age, term, and agreed annual mileage. You only pay this lump sum if you decide to keep the car at the end of the agreement.",
      },
      {
        question: "Do I pay interest on the balloon payment during a PCP deal?",
        answer:
          "Yes. Even though you do not repay the balloon capital until the end of the agreement, you are still borrowing that capital throughout the contract term, so interest is charged on the full financed balance (including the deferred GFV).",
      },
      {
        question: "What happens if I go over my PCP mileage limit?",
        answer:
          "If you hand the car back at the end of the agreement, the finance provider will charge an excess mileage fee (typically 5p to 30p per mile) for every mile driven above the contracted allowance. If you pay the balloon payment to buy the car, excess mileage charges do not apply.",
      },
    ],
  },
};

export function CalculatorFallbackGuide({
  calc,
}: {
  calc: {
    id: string;
    name: string;
    slug: string;
    category: string;
    subcategory?: string;
    rulesSensitive?: boolean;
  };
}) {
  const priority = PRIORITY_FALLBACK_CONTENT[calc.id];
  const fields = (mappings[calc.id] ?? []).filter((f) => !f.name.endsWith("_custom"));
  const categoryDetails = getCategoryDetails(calc.category);

  return (
    <article
      className="flex flex-col gap-8 border-t border-slate-200 pt-8"
      aria-labelledby="calculator-overview-heading"
    >
      <header className="flex flex-col gap-2">
        <h2
          id="calculator-overview-heading"
          className="text-2xl font-bold tracking-tight text-slate-900"
        >
          {priority ? priority.title : "Methodology, inputs and UK guidance"}
        </h2>
        <p className="text-base text-slate-700 leading-relaxed">
          {priority
            ? priority.summary
            : `This ${calc.name} provides instant, browser-based estimates for UK ${
                calc.subcategory ? `${calc.subcategory.toLowerCase()} ` : ""
              }calculations within ${calc.category}. ${categoryDetails.summary}`}
        </p>
      </header>

      {priority ? (
        <>
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-slate-900">Calculation method</h3>
            <p className="text-slate-700 leading-relaxed">{priority.methodology}</p>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-slate-900">Key UK considerations</h3>
            <ul className="flex flex-col gap-2 list-disc pl-5 text-slate-700">
              {priority.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Method &amp; standards</h3>
          <p className="text-slate-700 leading-relaxed">
            All calculations run locally in your browser using deterministic formulas verified against
            independent benchmark test cases.{" "}
            {calc.rulesSensitive
              ? "Where statutory UK thresholds or tax rates apply, figures reflect the 2026/27 UK ruleset."
              : "Results update immediately when you adjust inputs and submit the form."}
          </p>
        </section>
      )}

      {fields.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Inputs explained</h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fields.map((field) => (
              <div
                key={field.name}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <dt className="text-sm font-semibold text-slate-900">{field.label}</dt>
                <dd className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {field.helperText
                    ? field.helperText
                    : field.options && field.options.length > 0
                    ? `Select from: ${field.options.map((o) => o.label).join(", ")}.`
                    : `Enter a value for ${field.label.toLowerCase()} to include it in the calculation.`}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {priority && priority.faqs.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Common questions</h3>
          <div className="flex flex-col gap-2">
            {priority.faqs.map((faq) => (
              <details
                key={faq.question}
                className="rounded-lg border border-slate-200 bg-white p-4 group"
              >
                <summary className="cursor-pointer font-medium text-slate-900 list-none flex items-center justify-between gap-2">
                  <span>{faq.question}</span>
                  <span className="text-slate-400 text-sm group-open:rotate-180 transition-transform">
                    ▾
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <footer className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-2 border-t border-slate-100">
        <Link
          href={categoryPath(calc.category)}
          className="font-medium text-slate-800 underline hover:text-slate-950"
        >
          Browse all {calc.category} calculators
        </Link>
        <Link
          href="/how-we-check-our-figures"
          className="font-medium text-slate-800 underline hover:text-slate-950"
        >
          How we check our figures
        </Link>
      </footer>
    </article>
  );
}
