/**
 * Editorial content for priority calculators that do not yet have an authored
 * Phase 2 guide in packages/calculator-content.
 *
 * This is plain data with no framework imports so that the root `tsc` test
 * build can check every worked-example figure against the calculation engine
 * (see tests/seo-audit-gsc-api.test.ts). If a figure here drifts from what the
 * engine returns, that test fails.
 *
 * Legal statements were checked against legislation.gov.uk on 18 December 2026
 * (Consumer Credit Act 1974 ss.94, 95A, 99, 100; Consumer Credit (Early
 * Settlement) Regulations 2004 regs 5 and 6). Claims that could not be checked
 * against a primary source (e.g. a specific FCA CONC rule number for the
 * representative APR test, or excess mileage on voluntary termination) are
 * deliberately not made.
 */

export interface FallbackFaq {
  question: string;
  answer: string;
}

export interface FallbackSource {
  title: string;
  url: string;
}

export interface FallbackWorkedExample {
  scenario: string;
  /** Inputs passed to the calculation engine, keyed by engine field name. */
  engineInputs: Record<string, number | string | boolean>;
  steps: string[];
  /** Figures quoted in the steps, each verified against the engine output of the same key. */
  outputs: Array<{ key: string; label: string; value: number | string }>;
}

export interface PriorityFallbackContent {
  title: string;
  summary: string;
  methodology: string;
  workedExample: FallbackWorkedExample;
  keyPoints: string[];
  keyPointsTitle?: string;
  faqs: FallbackFaq[];
  sources: FallbackSource[];
}

const CCA_S94: FallbackSource = {
  title: "Consumer Credit Act 1974, section 94 (right to complete payments ahead of time)",
  url: "https://www.legislation.gov.uk/ukpga/1974/39/section/94",
};
const CCA_S95A: FallbackSource = {
  title: "Consumer Credit Act 1974, section 95A (compensation for early repayment)",
  url: "https://www.legislation.gov.uk/ukpga/1974/39/section/95A",
};
const EARLY_SETTLEMENT_REGS: FallbackSource = {
  title: "Consumer Credit (Early Settlement) Regulations 2004",
  url: "https://www.legislation.gov.uk/uksi/2004/1483/contents",
};
const CCA_S99: FallbackSource = {
  title: "Consumer Credit Act 1974, section 99 (right to terminate hire-purchase etc. agreements)",
  url: "https://www.legislation.gov.uk/ukpga/1974/39/section/99",
};
const CCA_S100: FallbackSource = {
  title: "Consumer Credit Act 1974, section 100 (liability of debtor on termination)",
  url: "https://www.legislation.gov.uk/ukpga/1974/39/section/100",
};

export const PRIORITY_FALLBACK_CONTENT: Record<string, PriorityFallbackContent> = {
  "FIN-002": {
    title: "How UK personal loan repayments are calculated",
    summary:
      "A fixed-rate personal loan is repaid in equal monthly instalments. Each instalment pays that month's interest on the outstanding balance, and the rest reduces what you owe.",
    methodology:
      "The calculator uses the standard repayment (annuity) formula. The annual interest rate you enter is divided by 12 to give a monthly rate, and the instalment is set so that the balance reaches exactly zero after the last payment: payment = P × r ÷ (1 − (1 + r)^−n), where P is the amount borrowed, r the monthly rate and n the number of months. If you choose to add an arrangement fee to the loan, it is borrowed too and attracts interest; if not, it is counted as an upfront cost. The total cost of borrowing is everything you pay out, minus the cash you actually receive. Lenders usually advertise an APR rather than a nominal rate. APR is an annualised rate that also reflects compulsory fees, so entering an APR here as the interest rate gives a monthly figure slightly above the lender's quote. Use the rate in your loan offer for the closest match.",
    workedExample: {
      scenario:
        "Borrowing £10,000 at 7.9% a year with no arrangement fee, comparing a 5-year term with a 3-year term.",
      engineInputs: { cash_received: 10000, rate: 7.9, years: 5, fee: 0, fee_financed: false },
      steps: [
        "The monthly rate is 7.9% ÷ 12 ≈ 0.658%, and a 5-year term is 60 payments.",
        "The repayment formula gives a monthly payment of £202.29.",
        "60 payments of £202.29 total £12,137.14, so the loan costs £2,137.14 in interest.",
        "Over 3 years instead (36 payments) the monthly payment rises to £312.90, but total interest falls to £1,264.49 — £872.65 less than the 5-year term.",
      ],
      outputs: [
        { key: "monthly_payment", label: "Monthly payment (5 years)", value: 202.29 },
        { key: "total_borrower_outflow", label: "Total repaid (5 years)", value: 12137.14 },
        { key: "total_borrowing_cost", label: "Total cost of borrowing (5 years)", value: 2137.14 },
      ],
    },
    keyPoints: [
      "An advertised 'representative' APR is not guaranteed. The rate you are offered depends on the lender's assessment of your credit history and circumstances, so always use the figure in your personal loan offer.",
      "Under section 94 of the Consumer Credit Act 1974 you can repay a regulated loan early, in full or in part, at any time. On full settlement the interest is rebated under the Consumer Credit (Early Settlement) Regulations 2004: the settlement date is normally 28 days after the lender receives your request (regulation 5) and, where more than a year of the loan remains, the lender may defer it by a further one month or 30 days (regulation 6).",
      "Under section 95A, a lender can only charge compensation for early repayment on a fixed-rate loan that is not secured on land, and only if the amount repaid early exceeds £8,000 (or several repayments within any 12-month period together exceed £8,000). The charge must be fair and objectively justified, and cannot exceed 1% of the amount repaid early (0.5% if one year or less remains) or the interest you would otherwise have paid.",
      "The result is an illustration of the repayment arithmetic for budgeting. It is not a credit decision, not a quote and not financial advice; the lender's pre-contract information is what applies to you.",
    ],
    faqs: [
      {
        question: "What is the difference between the interest rate and the APR?",
        answer:
          "The interest rate is the charge on the money borrowed. The APR expresses the total cost of credit, including compulsory fees, as an annual rate, so it is the better figure for comparing lenders. This calculator works from the interest rate, with any arrangement fee entered separately.",
      },
      {
        question: "Does a longer loan term reduce my total cost?",
        answer:
          "No. A longer term lowers the monthly payment but you pay interest for more months, so the total cost rises. In the worked example, stretching £10,000 at 7.9% from 3 to 5 years cuts the monthly payment by £110.61 but adds £872.65 of interest.",
      },
      {
        question: "Can I pay off my personal loan early?",
        answer:
          "Yes. Section 94 of the Consumer Credit Act 1974 lets you settle a regulated loan early at any time, and you receive a rebate of future interest. On a fixed-rate loan the lender may charge a capped compensation fee, but only where more than £8,000 is repaid early in a 12-month period (section 95A). Ask your lender for a settlement figure.",
      },
    ],
    sources: [CCA_S94, EARLY_SETTLEMENT_REGS, CCA_S95A],
  },
  "MAT-006": {
    title: "How to add, subtract, multiply and divide fractions",
    summary: "Use the calculator to find an exact simplified fraction and its decimal equivalent. Enter two fractions (or whole numbers), select an operation and follow the working shown with your result.",
    methodology: "For addition and subtraction, rewrite both fractions with a common denominator, then add or subtract their numerators. For multiplication, multiply the two numerators and the two denominators. For division, invert the second fraction and multiply. Finally, divide the numerator and denominator by their greatest common divisor to simplify.",
    workedExample: {
      scenario: "Add 1/2 and 1/3.",
      engineInputs: { a: "1/2", b: "1/3", op: "+" },
      steps: [
        "Use the common denominator 6: 1/2 = 3/6 and 1/3 = 2/6.",
        "Add the numerators while keeping the denominator: 3/6 + 2/6 = 5/6.",
        "5 and 6 share no common factor other than 1, so the result is already simplified.",
        "The decimal equivalent is approximately 0.83333333.",
      ],
      outputs: [
        { key: "fraction", label: "Simplified fraction", value: "5/6" },
        { key: "decimal", label: "Decimal equivalent", value: 0.83333333 },
      ],
    },
    keyPointsTitle: "Tips for working with fractions",
    keyPoints: [
      "A denominator can never be zero. Division by a fraction with a zero numerator is also undefined.",
      "Negative fractions and whole numbers are supported. For a mixed number such as 1 and 1/2, enter the improper fraction 3/2.",
      "The fraction answer is exact within the supported input range. The decimal equivalent is rounded to a maximum of eight decimal places.",
    ],
    faqs: [
      { question: "How do I add fractions with different denominators?", answer: "Find a common denominator, express both fractions using it, add the numerators, and simplify the resulting fraction." },
      { question: "How do I divide fractions?", answer: "Turn the second fraction upside down and multiply, then simplify. You cannot divide by zero." },
      { question: "Can I use negative fractions or whole numbers?", answer: "Yes. Enter a negative fraction such as -3/4 or a whole number such as 2." },
    ],
    sources: [],
  },
  "DAT-009": {
    title: "How to calculate weekly work hours and overtime pay",
    summary: "Build a weekly time card from start and finish times, unpaid breaks and your agreed hourly rate. The results show hours worked, overtime and estimated gross pay, including shifts that cross midnight.",
    methodology: "For each day, deduct unpaid break minutes from the elapsed shift time. An end time earlier than the start time is treated as the following day. Add the worked hours and compare the total with your weekly overtime threshold. Regular hours are paid at the entered hourly rate, and overtime hours at the rate multiplied by the chosen overtime multiplier. Set the overtime threshold to zero if no separate overtime calculation applies.",
    workedExample: {
      scenario: "Five shifts from 08:00 to 18:00, with a 30-minute unpaid break each day. Hourly pay is £15 and hours above 40 are paid at 1.5 times that rate.",
      engineInputs: {
        shifts: JSON.stringify(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(day => ({ day, start: "08:00", end: "18:00", break_minutes: 30 }))),
        overtime_threshold: 40,
        hourly_rate: 15,
        overtime_multiplier: 1.5,
      },
      steps: [
        "Each ten-hour shift contains a half-hour unpaid break, leaving 9.5 hours worked.",
        "Five shifts × 9.5 hours = 47.5 total hours; 40 regular and 7.5 overtime.",
        "Regular pay = 40 × £15 = £600.",
        "Overtime pay = 7.5 × £22.50 = £168.75.",
        "Estimated gross pay = £768.75 before deductions.",
      ],
      outputs: [
        { key: "total_hours", label: "Hours worked", value: 47.5 },
        { key: "regular_hours", label: "Regular hours", value: 40 },
        { key: "overtime_hours", label: "Overtime hours", value: 7.5 },
        { key: "regular_pay", label: "Regular pay", value: 600 },
        { key: "overtime_pay", label: "Overtime pay", value: 168.75 },
        { key: "total_pay", label: "Gross pay", value: 768.75 },
      ],
    },
    keyPointsTitle: "Timesheet considerations",
    keyPoints: [
      "Enter one shift per working day in the week. Use a separate calculation for another week.",
      "Paid breaks are not deducted. Enter only the unpaid minutes that should reduce working time.",
      "Enter your contracted overtime threshold, hourly rate and multiplier; this tool does not determine employment entitlement.",
      "The pay estimate excludes tax, National Insurance, pension and other payroll deductions.",
    ],
    faqs: [
      { question: "Can the calculator handle night shifts?", answer: "Yes. For example, 22:00 to 06:00 is eight elapsed hours before any unpaid break." },
      { question: "What does 7.5 hours mean?", answer: "7.5 decimal hours means 7 hours and 30 minutes, not 7 hours and 50 minutes." },
      { question: "Does it calculate take-home pay?", answer: "No. It estimates gross pay before deductions. Use the take-home pay calculator separately to estimate net pay." },
    ],
    sources: [],
  },
  "AUT-003": {
    title: "How PCP car finance and balloon payments work",
    summary:
      "Personal Contract Purchase (PCP) splits a car's cost into a deposit, fixed monthly payments and an optional final payment — the guaranteed future value (GFV), often called the balloon.",
    methodology:
      "The calculator subtracts your deposit and any dealer contribution from the vehicle price to give the amount financed. The GFV is deferred to the end of the agreement, so the monthly payments repay the rest of the amount financed plus interest on the whole outstanding balance, including the deferred GFV. That interest on the balloon is shown separately because it is why PCP monthly payments look low but still carry a significant cost. The APR is treated as an annual effective rate, so the monthly rate is the twelfth root of (1 + APR) minus 1 rather than APR ÷ 12. The calculator then shows the three end-of-agreement outcomes — hand the car back, pay the GFV plus any option-to-purchase fee to own it, or account for excess mileage if you expect to drive more than the allowance.",
    workedExample: {
      scenario:
        "A £25,000 car with a £3,000 deposit over 48 months at 9.9% APR, a £10,000 GFV, a £10 option fee, a 10,000-mile annual allowance, 12,000 miles a year expected, and an 8p per mile excess charge.",
      engineInputs: {
        vehicle_price: 25000,
        deposit: 3000,
        dealer_contribution: 0,
        apr: 9.9,
        term_months: 48,
        gmfv: 10000,
        option_fee: 10,
        annual_mileage_allowance: 10000,
        expected_annual_mileage: 12000,
        excess_pence_per_mile: 8,
      },
      steps: [
        "The amount financed is £25,000 − £3,000 = £22,000.",
        "With £10,000 deferred as the GFV, the monthly payment is £380.33, or £18,255.60 over 48 months.",
        "Of that, £3,144.97 is interest on the £10,000 balloon, which is charged for the whole term even though none of it is repaid until the end.",
        "Handing the car back costs £21,255.60 in total (deposit plus monthly payments). Buying it costs £31,265.60 including the GFV and option fee; excluding the £10 option fee, that is £6,255.60 more than the £25,000 cash price.",
        "Driving 12,000 miles a year against a 10,000 allowance adds 8,000 excess miles, or £640 at 8p a mile, if you hand the car back.",
      ],
      outputs: [
        { key: "amount_financed", label: "Amount financed", value: 22000 },
        { key: "monthly_payment", label: "Monthly payment", value: 380.33 },
        { key: "total_of_monthly_payments", label: "Total of monthly payments", value: 18255.6 },
        { key: "interest_on_balloon", label: "Interest on the balloon", value: 3144.97 },
        { key: "total_if_car_handed_back", label: "Total if car handed back", value: 21255.6 },
        { key: "total_if_car_purchased", label: "Total if car purchased", value: 31265.6 },
        { key: "total_charge_for_credit_if_purchased", label: "Cost above cash price (excluding option fee)", value: 6255.6 },
        { key: "excess_mileage_charge", label: "Excess mileage charge", value: 640 },
      ],
    },
    keyPoints: [
      "At the end of a PCP you can usually pay the GFV (plus any option-to-purchase fee) to own the car, return it with nothing more to pay subject to the agreement's condition and mileage terms, or part-exchange it and use any equity above the GFV.",
      "Excess mileage is charged at the pence-per-mile rate in your agreement if you return the car at the end having driven more than the contracted allowance.",
      "Interest is charged on the whole amount financed, including the deferred GFV, so a PCP can cost more in interest than a loan of the same rate repaid in full over the same term.",
      "Most PCPs are regulated hire-purchase or conditional sale agreements; check yours. For those agreements, section 99 of the Consumer Credit Act 1974 lets you end the agreement by notice at any time before the final payment falls due. Under section 100, if what you have paid and owe is less than half of the agreement's 'total price', you must pay the difference (unless the agreement provides for less), and you may also owe compensation if you have not taken reasonable care of the car.",
    ],
    faqs: [
      {
        question: "What is the guaranteed future value (GFV)?",
        answer:
          "The GFV is the finance provider's estimate of the car's minimum value at the end of the agreement, based on the term and the agreed annual mileage. You only pay it if you decide to keep the car.",
      },
      {
        question: "Do I pay interest on the balloon payment during a PCP deal?",
        answer:
          "Yes. You are borrowing the GFV for the whole agreement even though you do not repay it until the end, so interest is charged on it throughout. In the worked example that interest is £3,144.97 over four years.",
      },
      {
        question: "How does voluntary termination work on a PCP?",
        answer:
          "If your PCP is a regulated hire-purchase or conditional sale agreement, section 99 of the Consumer Credit Act 1974 lets you end it by notice at any time before the final payment is due and return the car. Section 100 means you may have to top up your payments to half of the 'total price' if you have paid less than that, plus compensation if the car has not been reasonably cared for. Ask your lender for the figure before deciding.",
      },
    ],
    sources: [CCA_S99, CCA_S100],
  },
};
