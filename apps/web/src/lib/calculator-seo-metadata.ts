export const SITE_NAME = "UK Calculator Platform";
export const TAX_YEAR = "2026/27";

export interface PrioritySEOMetadata {
  title: string;
  description: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  searchIntent: string;
}

export function generateCalculatorDescription(calc: {
  name: string;
  category: string;
  subcategory?: string;
  rulesSensitive?: boolean;
}): string {
  const topic = calc.subcategory ? `${calc.subcategory.toLowerCase()} ` : "";
  const base = `Free ${calc.name.replace(/ Calculator$/i, "")} calculator for the UK. Work out ${topic}figures in the ${calc.category.toLowerCase()} category`;
  return calc.rulesSensitive
    ? `${base}, using ${TAX_YEAR} UK rules. Estimates only - not financial or tax advice.`
    : `${base}. Estimates only - not financial or tax advice.`;
}

/**
 * Editorial Search-Intent & Metadata Mapping for high-value UK calculator journeys.
 * These hand-crafted titles and descriptions optimize CTR and satisfy genuine search intent,
 * while all other calculators cleanly fall back to the dynamic generator.
 */
export const PRIORITY_SEO_METADATA: Record<string, PrioritySEOMetadata> = {
  "TAX-001": {
    title: `UK Income Tax Calculator 2026/27 | Free Tax & Take-Home Tool | ${SITE_NAME}`,
    description: "Work out your 2026/27 UK Income Tax by band, including Scottish rates and the Personal Allowance taper above £100,000. Free, using HMRC rates.",
    primaryKeyword: "income tax calculator uk",
    secondaryKeywords: ["uk income tax 2026/27", "personal allowance taper calculator", "hmrc income tax rates"],
    searchIntent: "Calculate personal income tax liabilities, marginal rates, and tax band thresholds under 2026/27 rules.",
  },
  "TAX-002": {
    title: `UK Salary Calculator 2026/27 | Gross to Net Pay & Deductions | ${SITE_NAME}`,
    description: "Convert a UK salary between yearly, monthly, weekly and hourly pay, before and after 2026/27 Income Tax and National Insurance. Free, with a worked example.",
    primaryKeyword: "salary calculator uk",
    secondaryKeywords: ["gross to net salary uk", "wage calculator uk", "paye tax calculator"],
    searchIntent: "Convert pay between frequencies and see net pay after Income Tax and National Insurance.",
  },
  "TAX-003": {
    title: `Take-Home Pay Calculator 2026/27 | UK Net Salary & Wage Tool | ${SITE_NAME}`,
    description: "Work out exactly how much net cash you take home each week, month, and year after UK tax, NI, and pension deductions under 2026/27 statutory rules.",
    primaryKeyword: "take home pay calculator",
    secondaryKeywords: ["net pay calculator uk", "monthly take home pay", "how much tax will i pay"],
    searchIntent: "Calculate exact net take-home pay per week, month, or year for household budgeting.",
  },
  "TAX-004": {
    title: `UK National Insurance Calculator 2026/27 | Class 1 NI Contributions | ${SITE_NAME}`,
    description: "Calculate employee and employer Class 1 National Insurance contributions using current UK statutory thresholds and 2026/27 rates.",
    primaryKeyword: "national insurance calculator",
    secondaryKeywords: ["class 1 ni calculator", "how much national insurance do i pay", "employer ni calculator uk"],
    searchIntent: "Calculate employee Class 1 NI contributions and understand Primary and Secondary thresholds.",
  },
  "TAX-015": {
    title: `UK VAT Calculator | Add or Remove 20%, 5% and 0% VAT | ${SITE_NAME}`,
    description: "Quickly add or remove 20% standard rate, 5% reduced rate, or zero-rate UK VAT. Get instant net, gross, and VAT amount breakdown.",
    primaryKeyword: "vat calculator uk",
    secondaryKeywords: ["add vat calculator", "remove vat calculator", "20 percent vat calculation"],
    searchIntent: "Add or strip 20% or 5% VAT from prices for invoicing, accounting, or consumer price checking.",
  },
  "PRO-001": {
    title: `UK Mortgage Repayment Calculator | Monthly Payments & Amortisation | ${SITE_NAME}`,
    description: "Calculate your monthly mortgage repayments, total interest payable, and amortisation schedule across any UK loan term and interest rate.",
    primaryKeyword: "mortgage repayment calculator uk",
    secondaryKeywords: ["uk mortgage calculator", "monthly mortgage payment", "mortgage interest calculator"],
    searchIntent: "Estimate monthly capital and interest mortgage payments across varying terms and rates.",
  },
  "PRO-002": {
    title: `UK Mortgage Affordability Calculator | How Much Can You Borrow? | ${SITE_NAME}`,
    description: "Estimate how much you can borrow for a UK home based on your salary, deposit, and lender stress test criteria. Understand your borrowing limits.",
    primaryKeyword: "mortgage affordability calculator",
    secondaryKeywords: ["how much mortgage can i get", "borrowing capacity calculator uk", "salary multiple mortgage"],
    searchIntent: "Determine maximum mortgage borrowing capacity based on household income and commitments.",
  },
  "PRO-023": {
    title: `Stamp Duty Calculator 2026/27 | UK SDLT Rates for Home Buyers | ${SITE_NAME}`,
    description: "Calculate UK Stamp Duty Land Tax (SDLT) on residential property purchases. Includes first-time buyer relief, home mover, and additional property surcharge rates.",
    primaryKeyword: "stamp duty calculator",
    secondaryKeywords: ["sdlt calculator uk", "stamp duty land tax", "first time buyer stamp duty"],
    searchIntent: "Calculate statutory Stamp Duty Land Tax (SDLT) brackets on English and Northern Irish property purchases.",
  },
  "INV-002": {
    title: `Compound Interest Calculator UK | Daily, Monthly & Annual Compounding | ${SITE_NAME}`,
    description: "Forecast long-term investment growth with compound interest and regular monthly deposits. See the exponential impact of reinvested returns over time.",
    primaryKeyword: "compound interest calculator uk",
    secondaryKeywords: ["compound interest formula", "investment growth calculator", "savings compounding tool"],
    searchIntent: "Model exponential capital accumulation over time with regular deposits and compounding frequency.",
  },
  "PEN-001": {
    title: `UK Pension Growth Calculator | Retirement Pot & Forecast Tool | ${SITE_NAME}`,
    description: "See what your UK pension pot could be worth at retirement from your current pot, your own and employer contributions, growth and annual fees. Free to use.",
    primaryKeyword: "pension calculator uk",
    secondaryKeywords: ["pension pot forecast", "workplace pension projection", "how much pension will i get"],
    searchIntent: "Project the size of a pension pot at retirement from contributions, growth and fees.",
  },
  "PRO-028": {
    title: `Property Capital Gains Tax Calculator | UK Residential CGT Tool | ${SITE_NAME}`,
    description: "Calculate UK Capital Gains Tax on residential property sales. Accounts for Private Residence Relief (PRR), allowable deductions, and current CGT statutory rates.",
    primaryKeyword: "property capital gains tax calculator",
    secondaryKeywords: ["cgt on property sale", "buy to let capital gains tax", "private residence relief cgt"],
    searchIntent: "Calculate Capital Gains Tax liability on buy-to-let or second home sales after reliefs and allowances.",
  },
  "TAX-020": {
    title: `Student Loan Repayment Calculator | UK Plan 1, 2, 4, 5 & Postgrad | ${SITE_NAME}`,
    description: "Calculate monthly student loan repayments for Plan 1, Plan 2, Plan 4 (Scotland), Plan 5, and Postgraduate loans based on your UK salary and statutory thresholds.",
    primaryKeyword: "student loan repayment calculator uk",
    secondaryKeywords: ["plan 2 student loan repayment", "student loan deductions paye", "plan 5 student loan threshold"],
    searchIntent: "Determine monthly student loan PAYE deductions across all UK repayment plan types.",
  },
  "ISA-007": {
    title: `SIPP vs ISA Calculator UK | Tax Relief & Growth Comparison | ${SITE_NAME}`,
    description: "Compare pension tax relief upfront with tax-free ISA withdrawals at retirement. Model the optimal tax-efficient wealth accumulation strategy.",
    primaryKeyword: "sipp vs isa calculator",
    secondaryKeywords: ["pension vs isa comparison", "sipp tax relief vs isa", "retirement tax efficiency"],
    searchIntent: "Evaluate the mathematical tax arbitrage between SIPP pension contributions and ISA savings wrappers.",
  },
  "PEN-011": {
    title: `FIRE Calculator UK | Financial Independence & Early Retirement Runway | ${SITE_NAME}`,
    description: "Calculate your Financial Independence number, annual withdrawal rate, and years until retirement based on your savings rate and investment returns.",
    primaryKeyword: "fire calculator uk",
    secondaryKeywords: ["financial independence retire early uk", "fire number calculator", "early retirement runway"],
    searchIntent: "Calculate the required FIRE portfolio target and years to financial independence based on annual expenses.",
  },
  "AUT-006": {
    title: `UK Fuel Cost Calculator | Trip & MPG | ${SITE_NAME}`,
    description: "Calculate the total fuel cost and cost per person for any UK car journey based on distance, mpg economy, and current petrol or diesel prices.",
    primaryKeyword: "fuel cost calculator uk",
    secondaryKeywords: ["petrol cost calculator", "diesel journey cost", "mileage cost per mile uk"],
    searchIntent: "Calculate total journey fuel costs and per-passenger split based on distance, fuel economy, and price per litre.",
  },
  "TAX-022": {
    title: `Making Tax Digital Calculator | Start Date | ${SITE_NAME}`,
    description: "Check if and when you must use Making Tax Digital for Income Tax. Enter your self-employed and rental income to see your start date and first deadline.",
    primaryKeyword: "making tax digital calculator",
    secondaryKeywords: ["mtd income tax threshold", "do i need making tax digital", "making tax digital landlords 2027"],
    searchIntent: "Find out whether and from which date a sole trader or landlord must use MTD for Income Tax.",
  },
  "TAX-023": {
    title: `Trading Allowance Calculator | £1,000 & £3,000 | ${SITE_NAME}`,
    description: "Check side hustle tax: compare the trading allowance with your actual expenses, for £1,000 in 2026/27 and the proposed £3,000 from April 2027.",
    primaryKeyword: "trading allowance calculator",
    secondaryKeywords: ["side hustle tax calculator", "£3,000 trading allowance", "do i need to declare side income"],
    searchIntent: "Decide between the trading allowance and actual expenses, and whether side income must be reported.",
  },
  "FIN-001": {
    title: `Loan Calculator UK | Monthly Repayments | ${SITE_NAME}`,
    description: "Work out the monthly repayment, total interest and total cost of any UK loan from the amount, interest rate and term. Free, with a worked example.",
    primaryKeyword: "loan calculator uk",
    secondaryKeywords: ["loan repayment calculator", "monthly loan repayment", "loan interest calculator uk"],
    searchIntent: "Estimate the monthly repayment and total interest on a fixed-rate loan.",
  },
  "FIN-002": {
    title: `Personal Loan Calculator UK | Loan Cost | ${SITE_NAME}`,
    description: "Estimate UK personal loan monthly repayments, total interest and borrowing cost. Enter the loan amount, interest rate, term and any arrangement fee.",
    primaryKeyword: "personal loan calculator uk",
    secondaryKeywords: ["personal loan cost", "uk loan repayment calculator", "monthly loan payment uk"],
    searchIntent: "Estimate monthly repayments and the total borrowing cost of a UK personal loan using the quoted interest rate, term and fees.",
  },
  "MAT-006": {
    title: `Fraction Calculator | Step-by-Step Solutions | ${SITE_NAME}`,
    description: "Add, subtract, multiply or divide fractions and whole numbers. See the simplified answer, decimal equivalent and step-by-step working.",
    primaryKeyword: "fraction calculator",
    secondaryKeywords: ["calculator with fractions", "fraction calculator with steps", "add and subtract fractions"],
    searchIntent: "Solve fraction arithmetic and understand each step, including a common denominator and simplification.",
  },
  "DAT-009": {
    title: `Time Card Calculator UK | Work Hours & Pay | ${SITE_NAME}`,
    description: "Calculate weekly work hours, unpaid breaks, overtime and estimated gross pay. Enter up to seven day or overnight shifts with simple timesheet controls.",
    primaryKeyword: "time card calculator",
    secondaryKeywords: ["work hours calculator", "payroll hours calculator", "timesheet calculator uk"],
    searchIntent: "Calculate the weekly total of worked hours after breaks and estimate regular and overtime pay.",
  },
  "AUT-003": {
    title: `PCP Finance Calculator UK | Monthly & Balloon | ${SITE_NAME}`,
    description: "Work out monthly PCP car finance payments, optional final balloon payment, total interest, and excess mileage charges for UK vehicle deals.",
    primaryKeyword: "pcp finance calculator uk",
    secondaryKeywords: ["personal contract purchase calculator", "pcp car finance uk", "balloon payment calculator"],
    searchIntent: "Calculate monthly PCP payments, guaranteed future value (GFV) balloon payment, and total finance cost for a UK car.",
  },
  "PEN-007": {
    title: `Retirement Income Calculator UK | 2026/27 Tax | ${SITE_NAME}`,
    description: "Estimate net annual and monthly retirement income for 2026/27 after taking your 25% tax-free lump sum, State Pension, and UK Income Tax.",
    primaryKeyword: "retirement income calculator uk",
    secondaryKeywords: ["pension drawdown income calculator", "net retirement income uk", "state pension tax calculator"],
    searchIntent: "Calculate post-tax annual and monthly retirement income combining pension drawdown, State Pension, and 2026/27 UK tax bands.",
  },
};

/**
 * Returns intent-matched metadata for priority calculators, or defaults to the standard formula.
 */
export function getCalculatorSEOMetadata(calc: {
  id: string;
  slug: string;
  name: string;
  category: string;
  subcategory?: string;
  rulesSensitive?: boolean;
}): {
  title: string;
  description: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  searchIntent?: string;
} {
  const priority = PRIORITY_SEO_METADATA[calc.id];
  if (priority) {
    return {
      title: priority.title,
      description: priority.description,
      primaryKeyword: priority.primaryKeyword,
      secondaryKeywords: priority.secondaryKeywords,
      searchIntent: priority.searchIntent,
    };
  }

  return {
    title: `${calc.name} | ${SITE_NAME}`,
    description: generateCalculatorDescription(calc),
  };
}

/**
 * Editorial Curated Related Calculators Mapping.
 * High-value canonical internal linking edges for core UK finance and utility journeys.
 */
export const CURATED_RELATED: Record<string, string[]> = {
  "TAX-001": ["TAX-002", "TAX-003", "TAX-004", "TAX-005", "ISA-007"],
  "TAX-002": ["TAX-001", "TAX-003", "TAX-004", "PEN-003"],
  "TAX-003": ["TAX-001", "TAX-002", "TAX-004", "TAX-020"],
  "TAX-004": ["TAX-001", "BUS-001", "BUS-003", "TAX-005"],
  "TAX-016": ["TAX-017", "TAX-022", "TAX-023", "TAX-001"],
  "TAX-017": ["TAX-016", "TAX-022", "TAX-023", "TAX-015"],
  "TAX-022": ["TAX-023", "TAX-016", "TAX-017", "PRO-018"],
  "TAX-023": ["TAX-016", "TAX-022", "TAX-017", "TAX-001"],
  "PRO-001": ["PRO-002", "PRO-003", "PRO-004", "PRO-008", "PRO-023"],
  "PRO-008": ["PRO-001", "PRO-002", "PRO-004", "FIN-001"],
  "PRO-023": ["PRO-001", "PRO-026", "PRO-027", "PRO-028"],
  "PRO-028": ["PRO-023", "TAX-013", "PRO-001", "TAX-001"],
  "PEN-001": ["PEN-002", "PEN-003", "PEN-007", "ISA-007"],
  "PEN-011": ["INV-025", "INV-026", "INV-029", "PEN-001"],
  "ISA-001": ["ISA-002", "ISA-007", "INV-001", "INV-002"],
  "INV-001": ["INV-002", "ISA-001", "PEN-001", "INV-025"],
  "INV-029": ["INV-025", "INV-026", "PEN-011", "INV-002"],
  "FIN-001": ["FIN-002", "FIN-003", "PRO-001", "AUT-001"],
  "AUT-001": ["AUT-002", "AUT-003", "CON-001", "FIN-001"],
  "HLT-001": ["HLT-002", "HLT-003", "HLT-004", "CON-001"],
  "HLT-020": ["HLT-019", "HLT-022", "HLT-023", "DAT-001"],
};

