import Link from "next/link";
import { mappings } from "./registry";
import { calculatorResultConfig } from "./fieldMappings";
import { categoryPath, getCategoryDetails } from "@/lib/site";
import { PRIORITY_FALLBACK_CONTENT } from "@/lib/calculator-fallback-content";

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
  const resultConfig = calculatorResultConfig[calc.id];
  const categoryDetails = getCategoryDetails(calc.category);

  const defaultPreview = fields
    .filter((f) => f.defaultValue !== undefined && f.defaultValue !== "")
    .slice(0, 4)
    .map((f) => `${f.label}: ${f.defaultValue}`);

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
            : `This ${calc.name} computes ${
                calc.subcategory ? `${calc.subcategory.toLowerCase()} ` : ""
              }figures within ${calc.category}. ${categoryDetails.summary}`}
        </p>
      </header>

      {priority ? (
        <>
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-slate-900">Calculation method</h3>
            <p className="text-slate-700 leading-relaxed">{priority.methodology}</p>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-slate-900">Worked example</h3>
            <p className="text-slate-700 leading-relaxed">{priority.workedExample.scenario}</p>
            <ol className="flex flex-col gap-2 list-decimal pl-5 text-slate-700">
              {priority.workedExample.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-slate-900">{priority.keyPointsTitle ?? "Key UK rules & considerations"}</h3>
            <ul className="flex flex-col gap-2 list-disc pl-5 text-slate-700">
              {priority.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Calculation scope &amp; example setup</h3>
          <p className="text-slate-700 leading-relaxed">
            The figures you enter are processed in your browser to produce the result.{" "}
            {calc.rulesSensitive
              ? "Statutory UK thresholds and rates used by this calculator are those for the 2026/27 tax year."
              : null}
          </p>
          {defaultPreview.length > 0 && (
            <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <span className="font-semibold text-slate-900">Pre-filled example inputs:</span>{" "}
              {defaultPreview.join(" • ")}.
              {resultConfig && resultConfig.rows.length > 0 && (
                <>
                  {" "}
                  Submitting computes{" "}
                  <span className="font-medium text-slate-800">
                    {resultConfig.rows.map((r) => r.label).join(", ")}
                  </span>
                  .
                </>
              )}
            </p>
          )}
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
                {(() => {
                  const description = field.helperText
                    ? field.helperText
                    : field.options && field.options.length > 0
                    ? `Options: ${field.options.map((o) => o.label).join(", ")}.`
                    : field.defaultValue !== undefined && field.defaultValue !== ""
                    ? `Pre-filled example: ${field.defaultValue}.`
                    : null;
                  return description ? (
                    <dd className="text-xs text-slate-600 mt-1 leading-relaxed">{description}</dd>
                  ) : null;
                })()}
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

      {priority && priority.sources.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold text-slate-900">Sources</h3>
          <ul className="flex flex-col gap-1 list-disc pl-5 text-sm text-slate-700">
            {priority.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  className="underline hover:text-slate-950"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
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
