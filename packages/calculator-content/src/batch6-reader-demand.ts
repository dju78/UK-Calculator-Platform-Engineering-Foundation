/**
 * Guides added after the original forty, for pages with clear search demand:
 * Making Tax Digital, the trading allowance and the loan calculator.
 *
 * GOV.UK pages were read on 25 December 2026. The Consumer Credit Act sections
 * were checked on legislation.gov.uk on 18 December 2026 (see
 * docs/TECHNICAL_SEO_AUDIT_2026_12.md). Every worked example is re-run against
 * the engine by tests/calculator-guides.test.ts.
 */
import type { CalculatorGuideDefinition } from "./types.js";

const REVIEWED = "2026-12-25";
const RULESET = { id: "uk-2026-27-v1", taxYear: "2026/27" } as const;

export const batch6ReaderDemandGuides: CalculatorGuideDefinition[] = [
  {
    calculatorId: "TAX-022",
    title: "When Making Tax Digital for Income Tax starts for you",
    summary:
      "Sole traders and landlords must use Making Tax Digital for Income Tax once their income before expenses passes a set threshold. The threshold falls from £50,000 to £30,000 on 6 April 2027 and to £20,000 on 6 April 2028.",
    purpose: [
      "Adds your self-employment and property income for each tax year, before expenses.",
      "Compares each total with the threshold that applies to that year.",
      "Shows your start date, your first quarterly deadline and how many updates you would send each year.",
      "Does not test exemptions or work out how much tax you owe.",
    ],
    methodology:
      "HMRC looks at qualifying income, which is your total self-employment and property income before expenses. Wages, dividends and pensions do not count. Each phase uses one tax year: 2024/25 income over £50,000 means a start date of 6 April 2026, 2025/26 income over £30,000 means 6 April 2027, and 2026/27 income over £20,000 means 6 April 2028. The calculator tests the years in order and reports the earliest phase you pass. The rule is 'over', so income of exactly £30,000 does not pass the £30,000 test. You send four quarterly updates a year for each self-employed business and for your property income, so a sole trader who also rents out a property sends eight.",
    formulaExplanation: {
      formula:
        "Qualifying income = self-employment income before expenses + property income before expenses. You must use Making Tax Digital from the first phase where qualifying income is over that phase's threshold.",
      steps: [
        "Add self-employment and property income for the tax year, before taking off any costs.",
        "Compare 2024/25 with £50,000, 2025/26 with £30,000 and 2026/27 with £20,000.",
        "Take the earliest year where your income is over the threshold.",
        "Multiply the number of income sources by four to get the updates due each year.",
      ],
    },
    workedExample: {
      scenario:
        "Amina is a self-employed decorator who also rents out a flat, and wants to know if the April 2027 change affects her.",
      engineInputs: {
        self_employment_2024_25: 28000, property_2024_25: 0,
        self_employment_2025_26: 24000, property_2025_26: 9000,
        self_employment_2026_27: 25000, property_2026_27: 9000,
        self_employed_businesses: 1,
      },
      displayInputs: [
        { label: "2024/25 income", display: "£28,000 self-employment, £0 property" },
        { label: "2025/26 income", display: "£24,000 self-employment, £9,000 property" },
        { label: "2026/27 income", display: "£25,000 self-employment, £9,000 property" },
        { label: "Self-employed businesses", display: "1" },
      ],
      steps: [
        "For 2024/25, £28,000 is not over £50,000, so she did not have to start in April 2026.",
        "For 2025/26, £24,000 + £9,000 = £33,000, which is over £30,000.",
        "Her start date is therefore 6 April 2027, even though neither income passes £30,000 alone.",
        "She has two sources, so she sends 2 × 4 = 8 quarterly updates a year.",
      ],
      outputs: [
        { key: "required", label: "Must she use Making Tax Digital?", value: "Yes", format: "text" },
        { key: "start_date", label: "Start date", value: "6 April 2027", format: "text" },
        { key: "qualifying_income_2025_26", label: "Qualifying income 2025/26", value: 33000, format: "currency" },
        { key: "first_quarterly_deadline", label: "First quarterly update due", value: "7 August 2027", format: "text" },
        { key: "quarterly_updates_per_year", label: "Quarterly updates each year", value: 8, format: "number" },
      ],
    },
    assumptions: [
      "Income is entered before expenses, and jointly owned property is entered as your share only.",
      "All your property income is treated as one source.",
      "Businesses are still trading when the start date arrives.",
      "The 2026/27 figures are your own estimate until the tax year ends on 5 April 2027.",
    ],
    limitations: [
      "Exemptions are not tested. Some are automatic and others, such as being digitally excluded, need an application to HMRC.",
      "Income from a partnership does not count and should not be entered.",
      "Foreign property income is not treated as a separate source here, so your number of updates could be higher.",
      "The calculator does not model leaving Making Tax Digital if your income later falls.",
    ],
    ruleStatus: "VERIFIED",
    ruleset: RULESET,
    officialSources: [
      {
        title: "Find out if and when you need to use Making Tax Digital for Income Tax",
        publisher: "GOV.UK",
        url: "https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax",
        sourceType: "government-guidance",
        verificationStatus: "VERIFIED",
        applicableRule: "Thresholds of £50,000, £30,000 and £20,000, the tax year each uses, and the start dates",
        effectivePeriod: "6 April 2026 to 6 April 2028",
      },
      {
        title: "Work out your qualifying income for Making Tax Digital for Income Tax",
        publisher: "GOV.UK",
        url: "https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax",
        sourceType: "government-guidance",
        verificationStatus: "VERIFIED",
        applicableRule: "Income is counted before expenses; joint property by share; wages, dividends and pensions excluded",
      },
      {
        title: "Send quarterly updates",
        publisher: "GOV.UK",
        url: "https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates",
        sourceType: "government-guidance",
        verificationStatus: "VERIFIED",
        applicableRule: "A quarterly update every three months for each self-employment and property business",
      },
    ],
    relatedCalculators: [
      { calculatorId: "TAX-023", why: "See whether a small side income is covered by the trading allowance." },
      { calculatorId: "TAX-016", why: "Estimate the Income Tax and National Insurance due on your profit." },
      { calculatorId: "PRO-018", why: "Work out the return on a rental property after its costs." },
    ],
    faqs: [
      {
        question: "Is the threshold based on profit or turnover?",
        answer:
          "Turnover. HMRC uses your income before expenses, so a business that takes £35,000 and makes a £12,000 profit is treated as having £35,000.",
      },
      {
        question: "Do my wages count towards the threshold?",
        answer:
          "No. Employment income taxed through PAYE, dividends, the State Pension and private pensions are all left out. Only self-employment and property income count.",
      },
      {
        question: "My property is jointly owned. How much do I enter?",
        answer:
          "Enter your own share of the rent before expenses. If a couple own a property equally and it earns £50,000, each has £25,000 of qualifying income from it.",
      },
      {
        question: "Do I still need to send a tax return?",
        answer:
          "Yes. Quarterly updates are summaries, not tax returns. You still finalise your tax position after the year ends, using software that works with Making Tax Digital.",
      },
    ],
    lastReviewed: REVIEWED,
  },
  {
    calculatorId: "TAX-023",
    title: "How the trading allowance works for side income",
    summary:
      "The trading allowance lets you earn a set amount of trading income tax free each year. It is £1,000 for 2026/27, and the government plans to raise it to £3,000 from 6 April 2027.",
    purpose: [
      "Compares your taxable profit using the trading allowance with your taxable profit using actual expenses.",
      "Shows whether this income normally has to be reported to HMRC, and by when to register.",
      "Lets you compare the current £1,000 allowance with the proposed £3,000 allowance.",
      "Does not work out the tax itself, because that depends on your other income.",
    ],
    methodology:
      "Add together everything your side hustles took in before costs, because one allowance covers them all. If the total is within the allowance, it is fully covered. If it is higher, you choose one of two methods. You can take the allowance off your income, or you can take off your actual allowable expenses, but never both. The allowance usually wins when your costs are low, and actual expenses win when your costs are higher than the allowance. The allowance can bring your profit down to zero but cannot create a loss. If your costs are more than your income, only the actual expenses method records that loss.",
    formulaExplanation: {
      formula:
        "Using the allowance: taxable profit = trading income − allowance, never below zero. Using expenses: taxable profit = trading income − allowable expenses.",
      steps: [
        "Add up all trading income for the tax year, before costs.",
        "Take off the trading allowance to get the first figure.",
        "Take off actual allowable expenses to get the second figure.",
        "The lower figure is the lower taxable profit.",
      ],
    },
    workedExample: {
      scenario:
        "Ben sells prints online alongside his job. In 2026/27 he takes £2,400 and spends £300 on materials and postage.",
      engineInputs: { tax_year: "2026/27", trading_income: 2400, allowable_expenses: 300, allowance_available: true },
      displayInputs: [
        { label: "Tax year", display: "2026/27" },
        { label: "Total trading income", display: "£2,400" },
        { label: "Allowable expenses", display: "£300" },
        { label: "Can use the allowance", display: "Yes" },
      ],
      steps: [
        "Using the allowance: £2,400 − £1,000 = £1,400.",
        "Using expenses: £2,400 − £300 = £2,100.",
        "The allowance gives a profit £700 lower.",
        "His income is over £1,000, so he must register by 5 October 2027.",
        "Under the proposed £3,000 allowance, the same income in 2027/28 would be fully covered.",
      ],
      outputs: [
        { key: "taxable_using_allowance", label: "Taxable profit using the allowance", value: 1400, format: "currency" },
        { key: "taxable_using_expenses", label: "Taxable profit using expenses", value: 2100, format: "currency" },
        { key: "lower_method", label: "Method giving the lower profit", value: "Trading allowance", format: "text" },
        { key: "register_by", label: "Register for Self Assessment by", value: "5 October 2027", format: "text" },
      ],
    },
    assumptions: [
      "All trading income for the year is added together, because there is one allowance for all your trades.",
      "Expenses entered are allowable for tax.",
      "The income is taxable trading income, not the occasional sale of your own belongings.",
    ],
    limitations: [
      "The £3,000 allowance was announced at Budget 2026 and depends on the Finance Bill becoming law.",
      "Rental income has its own separate allowance, which is not covered here.",
      "The result is a taxable profit, not a tax bill.",
      "You may need to register for other reasons, for example to claim a loss or to pay voluntary National Insurance.",
    ],
    ruleStatus: "VERIFIED",
    ruleset: RULESET,
    officialSources: [
      {
        title: "Tax-free allowances on property and trading income",
        publisher: "GOV.UK",
        url: "https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income",
        sourceType: "government-guidance",
        verificationStatus: "VERIFIED",
        applicableRule: "£1,000 allowance, partial relief, who cannot use it, and registering by 5 October",
      },
      {
        title: "Increasing the trading allowance",
        publisher: "GOV.UK",
        url: "https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance",
        sourceType: "government-guidance",
        verificationStatus: "VERIFIED",
        applicableRule: "Proposed £3,000 allowance and reporting threshold from 6 April 2027",
        effectivePeriod: "2027 to 2028 onwards",
      },
    ],
    relatedCalculators: [
      { calculatorId: "TAX-016", why: "Turn the taxable profit into an estimate of tax and National Insurance." },
      { calculatorId: "TAX-022", why: "Check whether your income is high enough for Making Tax Digital." },
      { calculatorId: "TAX-017", why: "See profit, tax and monthly take-home pay for a sole trader." },
    ],
    faqs: [
      {
        question: "Do I get £1,000 for each side hustle?",
        answer:
          "No. There is one trading allowance a year for all your trading income. If you earn £600 from one activity and £500 from another, your total is £1,100.",
      },
      {
        question: "Can I claim the allowance and my expenses?",
        answer:
          "No, you choose one. If your allowable expenses are higher than the allowance, using actual expenses gives a lower taxable profit.",
      },
      {
        question: "Who cannot use the trading allowance?",
        answer:
          "You cannot use it for partnership income, or for income from your employer, your spouse's or civil partner's employer, or a company that you or someone connected to you owns or controls.",
      },
      {
        question: "Does the £3,000 allowance apply now?",
        answer:
          "No. The £1,000 allowance applies until 5 April 2027. The higher figure is planned for 6 April 2027 onwards.",
      },
    ],
    lastReviewed: REVIEWED,
  },
  {
    calculatorId: "FIN-001",
    title: "How loan repayments are worked out",
    summary:
      "A fixed-rate loan is repaid in equal monthly payments. Each payment covers that month's interest first, and the rest reduces what you owe.",
    purpose: [
      "Works out the monthly payment from the amount, the interest rate and the term.",
      "Shows the total you would repay and how much of it is interest.",
      "Does not include arrangement fees, which the personal loan calculator can add.",
    ],
    methodology:
      "The annual interest rate is divided by twelve to give a monthly rate. The payment is then set so that the balance reaches zero after the last month: payment = P × r ÷ (1 − (1 + r)^−n), where P is the amount borrowed, r is the monthly rate and n is the number of months. Early payments are mostly interest because the balance is still high. Later payments are mostly repayment. This is why a longer term costs more overall even though each payment is smaller.",
    formulaExplanation: {
      formula: "Monthly payment = P × r ÷ (1 − (1 + r)^−n). Total interest = monthly payment × n − P.",
      steps: [
        "Divide the annual rate by 12.",
        "Multiply the years by 12 to get the number of payments.",
        "Apply the formula to get the monthly payment.",
        "Multiply by the number of payments and subtract the amount borrowed to get the interest.",
      ],
    },
    workedExample: {
      scenario: "Priya borrows £10,000 at 6% over 5 years and wants to know the monthly cost.",
      engineInputs: { principal: 10000, annual_rate: 6, years: 5 },
      displayInputs: [
        { label: "Loan amount", display: "£10,000" },
        { label: "Annual interest rate", display: "6%" },
        { label: "Loan term", display: "5 years" },
      ],
      steps: [
        "The monthly rate is 6% ÷ 12 = 0.5%, and there are 60 payments.",
        "The formula gives a monthly payment of £193.33.",
        "Total repaid is £11,599.68, so the interest is £1,599.68.",
        "Over 3 years the payment would rise to £304.22, but the interest would fall to £951.90.",
      ],
      outputs: [
        { key: "monthly_payment", label: "Monthly payment", value: 193.33, format: "currency" },
        { key: "total_repayment", label: "Total repaid", value: 11599.68, format: "currency" },
        { key: "total_interest", label: "Total interest", value: 1599.68, format: "currency" },
      ],
    },
    assumptions: [
      "The interest rate stays the same for the whole term.",
      "Payments are monthly, equal and made on time.",
      "There are no fees, payment holidays or extra payments.",
    ],
    limitations: [
      "A lender's advertised APR includes compulsory fees, so entering it here gives a slightly different payment from the lender's quote.",
      "The rate you are offered depends on the lender's own checks and may differ from the advertised rate.",
      "This is an illustration for budgeting, not a quote or a credit decision.",
    ],
    ruleStatus: "NOT RULE-SENSITIVE",
    officialSources: [
      {
        title: "Consumer Credit Act 1974, section 94",
        publisher: "legislation.gov.uk",
        url: "https://www.legislation.gov.uk/ukpga/1974/39/section/94",
        sourceType: "legislation",
        verificationStatus: "VERIFIED",
        applicableRule: "The right to repay a regulated loan early, in full or in part, at any time",
      },
      {
        title: "Consumer Credit Act 1974, section 95A",
        publisher: "legislation.gov.uk",
        url: "https://www.legislation.gov.uk/ukpga/1974/39/section/95A",
        sourceType: "legislation",
        verificationStatus: "VERIFIED",
        applicableRule: "Limits on the charge a lender may make for early repayment of a fixed-rate loan",
      },
    ],
    relatedCalculators: [
      { calculatorId: "FIN-002", why: "Add an arrangement fee and see how it changes the total cost." },
      { calculatorId: "FIN-009", why: "Find out how long it takes to clear an existing debt." },
      { calculatorId: "PRO-001", why: "Use this instead if the borrowing is a mortgage on a home." },
    ],
    faqs: [
      {
        question: "Is it cheaper to borrow over a shorter term?",
        answer:
          "In total, yes. In the example above, 3 years instead of 5 saves £647.78 in interest, but each monthly payment is £110.89 higher.",
      },
      {
        question: "Can I repay a loan early?",
        answer:
          "For a regulated loan, yes. Section 94 of the Consumer Credit Act 1974 lets you repay early at any time. The lender may make a limited charge in some cases, so ask for a settlement figure first.",
      },
      {
        question: "Should I enter the interest rate or the APR?",
        answer:
          "Use the interest rate in your loan offer if you have it. The APR also reflects compulsory fees, so it is better for comparing lenders than for working out the exact payment.",
      },
    ],
    lastReviewed: REVIEWED,
  },
];
