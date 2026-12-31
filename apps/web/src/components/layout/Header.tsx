import Link from "next/link";
import { getLiveCalculator, liveCalculators } from "@/lib/calculators";
import { calculatorPath } from "@/lib/site";

export function Header() {
  const salary = getLiveCalculator("TAX-002");
  const mortgage = getLiveCalculator("PRO-001");
  return (
    <header className="uk-header no-print">
      <a className="uk-skip-link" href="#main-content">Skip to main content</a>
      <div className="uk-container uk-header-inner">
        <Link href="/" className="uk-brand" aria-label="UK Calculator Platform home">
          <span className="uk-brand-mark" aria-hidden="true"><span>+</span><span>−</span><span>×</span><span>=</span></span>
          <span><strong>UKCalc</strong><small>UK Calculator Platform</small></span>
        </Link>
        <nav aria-label="Main Navigation" className="uk-nav">
          <Link href="/">Home</Link>
          <Link href="/#calculator-directory">Browse</Link>
          {salary && <Link href={calculatorPath(salary.slug)}>Salary</Link>}
          {mortgage && <Link href={calculatorPath(mortgage.slug)}>Mortgage</Link>}
          <Link href="/how-we-check-our-figures">How we check our figures</Link>
        </nav>
        <div className="uk-header-right">
          <span className="uk-year-label">2026/27 tax year</span>
          <Link href="/#calculator-directory" className="uk-secondary-action">Browse {liveCalculators.length} tools</Link>
        </div>
      </div>
    </header>
  );
}
