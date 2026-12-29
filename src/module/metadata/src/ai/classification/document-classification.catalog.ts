import type { knownCategories, systemFolderKeys } from "@timestate/module-private-files/schemas";

type Root = Exclude<(typeof systemFolderKeys)[number], "uncategorized">;
type Category = (typeof knownCategories)[number];
const roots = {
  banking: "Banking",
  credit_borrowing: "Credit & Borrowing",
  retirement: "Retirement",
  investments: "Investments",
  insurance: "Insurance",
  payments: "Payments",
} satisfies Record<Root, string>;

function route(root: Root, folder: string, category: Category, evidence: RegExp) {
  return { root, rootName: roots[root], folder, category, evidence };
}

/** This closed catalog mirrors the existing six domains and 23 category folders. */
export const documentRoutes = {
  bank_accounts: route(
    "banking",
    "Bank Accounts",
    "bank_statement",
    /\bbank\s+(?:account\s+)?statement\b|\b(?:savings|current)\s+(?:bank\s+)?account\s+statement\b|\bstatement\s+of\s+(?:savings|current|bank)\s+account\b|\b(?:account statement|statement of account)\b[\s\S]{0,500}\b(?:IFSC|MICR|branch code|account type\s*[: -]\s*(?:savings|current))\b/iu,
  ),
  deposits: route(
    "banking",
    "Deposits",
    "fixed_deposit",
    /\b(?:fixed|term)\s+deposit\s+(?:receipt|certificate|statement|advice|account)\b/iu,
  ),
  recurring_deposits: route(
    "banking",
    "Deposits",
    "savings",
    /\brecurring\s+deposit\s+(?:receipt|certificate|statement|advice|account)\b/iu,
  ),
  credit_cards: route(
    "credit_borrowing",
    "Credit Cards",
    "credit_card_statement",
    /\bcredit\s+card\s+(?:statement|bill|agreement)\b|\bcard\s+statement\b[^\n]{0,80}\bcredit\b|\bminimum\s+(?:amount|payment)\s+due\b/iu,
  ),
  secured_loans: route(
    "credit_borrowing",
    "Secured Loans",
    "loan",
    /\b(?:home|housing|mortgage|vehicle|car|gold|secured)\s+loan\b|\bloan\s+against\s+(?:property|securities)\b/iu,
  ),
  unsecured_loans: route(
    "credit_borrowing",
    "Unsecured Loans",
    "loan",
    /\b(?:personal|unsecured)\s+loan\b/iu,
  ),
  credit_lines: route(
    "credit_borrowing",
    "Credit Lines",
    "loan",
    /\b(?:line\s+of\s+credit|credit\s+line|overdraft)\s+(?:statement|agreement|facility|account|sanction)\b/iu,
  ),
  bnpl: route(
    "credit_borrowing",
    "BNPL",
    "loan",
    /\b(?:buy\s+now\s+pay\s+later|BNPL|pay\s+later)\s+(?:statement|agreement|credit|bill|account|facility)\b/iu,
  ),
  provident_funds: route(
    "retirement",
    "Provident Funds",
    "retirement",
    /\b(?:employee'?s?\s+provident\s+fund|provident\s+fund\s+(?:statement|passbook)|EPFO\s+passbook|EPF\s+(?:statement|passbook))\b/iu,
  ),
  pension_schemes: route(
    "retirement",
    "Pension Schemes",
    "retirement",
    /\b(?:national\s+pension\s+(?:system|scheme)|pension\s+(?:statement|scheme)|NPS\s+(?:statement|account))\b/iu,
  ),
  equity: route(
    "investments",
    "Equity",
    "investment",
    /\b(?:equity\s+holdings|shareholding\s+statement|demat\s+holding(?:s)?\s+statement)\b/iu,
  ),
  mutual_funds: route(
    "investments",
    "Mutual Funds",
    "investment",
    /\bmutual\s+fund\s+(?:statement|folio|investment|account)\b|\bMF\s+folio\b/iu,
  ),
  trading: route(
    "investments",
    "Trading",
    "investment",
    /\b(?:contract\s+note|trade\s+confirmation|trading\s+account\s+statement|trade\s+statement)\b/iu,
  ),
  fixed_income: route(
    "investments",
    "Fixed Income",
    "investment",
    /\b(?:bond|debenture)\s+(?:holding|certificate|statement|interest\s+advice)\b/iu,
  ),
  government_savings: route(
    "investments",
    "Government Savings",
    "savings",
    /\b(?:public\s+provident\s+fund|PPF\s+account|sukanya\s+samriddhi|national\s+savings\s+certificate|post\s+office\s+savings)\b/iu,
  ),
  gold_commodities: route(
    "investments",
    "Gold & Commodities",
    "investment",
    /\b(?:sovereign\s+gold\s+bond|digital\s+gold\s+(?:statement|holdings)|commodity\s+holding(?:s)?\s+statement)\b/iu,
  ),
  real_estate: route(
    "investments",
    "Real Estate",
    "investment",
    /\b(?:property\s+sale\s+deed|real\s+estate\s+investment\s+statement|REIT\s+holding(?:s)?\s+statement)\b/iu,
  ),
  health_insurance: route(
    "insurance",
    "Health Insurance",
    "insurance",
    /\b(?:health|medical)\s+insurance\s+(?:policy|premium|certificate|claim)\b/iu,
  ),
  life_insurance: route(
    "insurance",
    "Life Insurance",
    "insurance",
    /\b(?:life|term\s+life)\s+insurance\s+(?:policy|premium|certificate|claim)\b/iu,
  ),
  motor_insurance: route(
    "insurance",
    "Motor Insurance",
    "insurance",
    /\b(?:motor|car|vehicle|two.wheeler)\s+insurance\s+(?:policy|premium|certificate|claim)\b/iu,
  ),
  property_travel_insurance: route(
    "insurance",
    "Property & Travel Insurance",
    "insurance",
    /\b(?:property|home|travel)\s+insurance\s+(?:policy|premium|certificate|claim)\b/iu,
  ),
  digital_money: route(
    "payments",
    "Digital Money",
    "payment",
    /\b(?:UPI\s+(?:payment\s+receipt|transaction\s+receipt|statement)|wallet\s+(?:statement|transaction\s+receipt)|digital\s+payment\s+receipt)\b/iu,
  ),
  cash: route("payments", "Cash", "receipt", /\bcash\s+(?:payment\s+receipt|receipt|voucher)\b/iu),
  transfers_mandates: route(
    "payments",
    "Transfers & Mandates",
    "payment",
    /\b(?:NACH\s+mandate|e.mandate\s+(?:confirmation|registration)|standing\s+instruction\s+mandate|NEFT\s+transfer\s+receipt|RTGS\s+transfer\s+receipt|IMPS\s+transfer\s+receipt)\b/iu,
  ),
} as const;
export type DocumentRouteKey = keyof typeof documentRoutes;

export function documentClassificationCandidates(text: string): DocumentRouteKey[] {
  // Document headings, not arbitrarily late transaction descriptions, are the evidence.
  const header = text.slice(0, 1600);
  return (Object.keys(documentRoutes) as DocumentRouteKey[]).filter((key) =>
    documentRoutes[key].evidence.test(header),
  );
}
