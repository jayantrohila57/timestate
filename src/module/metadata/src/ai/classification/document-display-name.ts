import type { DocumentRouteKey } from "./document-classification.catalog.js";

const labels: Record<DocumentRouteKey, string> = {
  bank_accounts: "Bank Statement",
  deposits: "Fixed Deposit",
  recurring_deposits: "Recurring Deposit",
  credit_cards: "Credit Card Statement",
  secured_loans: "Secured Loan",
  unsecured_loans: "Unsecured Loan",
  credit_lines: "Credit Line",
  bnpl: "Buy Now Pay Later",
  provident_funds: "Provident Fund",
  pension_schemes: "Pension Scheme",
  equity: "Equity Holdings",
  mutual_funds: "Mutual Fund",
  trading: "Trading Document",
  fixed_income: "Fixed Income",
  government_savings: "Government Savings",
  gold_commodities: "Gold and Commodities",
  real_estate: "Real Estate Document",
  health_insurance: "Health Insurance",
  life_insurance: "Life Insurance",
  motor_insurance: "Motor Insurance",
  property_travel_insurance: "Property and Travel Insurance",
  digital_money: "Digital Payment",
  cash: "Cash Receipt",
  transfers_mandates: "Transfer or Mandate",
};

/** Only explicit ISO dates in a closed set of headings; never names, accounts or balances. */
export function explicitDocumentDate(text: string): string | undefined {
  const dates = [
    ...text
      .slice(0, 1600)
      .matchAll(
        /^\s*(?:statement|document|issue|receipt) date\s*[:=]\s*(\d{4}-\d{2}-\d{2})\s*$/gim,
      ),
  ].map((m) => m[1]);
  const unique = [...new Set(dates)];
  if (unique.length !== 1 || !unique[0]) return undefined;
  const date = unique[0];
  const parsed = new Date(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/u.test(date) &&
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
    ? date
    : undefined;
}

/** A closed catalog + optional date; never model-authored text. Preserve exact extension case. */
export function documentDisplayName(
  route: DocumentRouteKey,
  original: string,
  date?: string,
  suffix = 1,
): string | undefined {
  const ext = original.match(/\.(pdf|xls|xlsx|csv|txt|jpe?g|png|webp|tiff?|bmp|gif)$/iu)?.[0];
  if (!(ext && labels[route] && Number.isInteger(suffix)) || suffix < 1 || suffix > 100)
    return undefined;
  const safeDate =
    date && explicitDocumentDate(`Document date: ${date}`) === date ? date : undefined;
  return `${labels[route]}${safeDate ? ` - ${safeDate}` : ""}${suffix === 1 ? "" : ` (${suffix})`}${ext}`;
}
