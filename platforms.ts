/* Where to invest — platform directory.
 *
 * DELIBERATE OMISSION: no fee amounts, interest rates or minimum amounts
 * appear in this file. Those change constantly and inventing them would be
 * worse than useless in a finance tool, so every entry links to the
 * provider's own page instead and the UI says to check there.
 *
 * What IS recorded here is durable: what kind of institution it is, which
 * product families it offers, who regulates it, what you need to open an
 * account, and how money comes back out. Those move on a scale of years.
 *
 * Every URL is an official first-party domain. Nothing here links to a
 * comparison site, an affiliate or a referral link, and there are no
 * commercial relationships of any kind behind this ordering.
 */

export type PlatformKind = "bank" | "broker" | "mf_platform" | "government" | "post_office";

export type Platform = {
  id: string;
  name: string;
  kind: PlatformKind;
  country: "IN";
  /** Product ids from catalog.ts that this provider can give access to. */
  products: string[];
  /** Who regulates it, and under what registration. */
  regulator: string;
  /** How to confirm that registration independently. */
  verify: string;
  opening: string[];
  feeModel: string;
  ease: "simple" | "moderate" | "involved";
  withdrawal: string;
  url: string;
  /** Provider's own charges page, where it is a stable published URL. */
  feesUrl?: string;
  note?: string;
};

export const KIND_LABEL: Record<PlatformKind, string> = {
  bank: "Bank",
  broker: "Stockbroker",
  mf_platform: "Mutual fund platform",
  government: "Government channel",
  post_office: "Post office",
};

/* Product families that share one investing process. */
export type ProcessFamily =
  | "deposit"
  | "mutual_fund"
  | "demat_equity"
  | "gsec"
  | "ppf"
  | "nps"
  | "gold";

export const PROCESS_OF: Record<string, ProcessFamily> = {
  savings: "deposit",
  fd: "deposit",
  rd: "deposit",
  corp_fd: "deposit",
  scss: "deposit",
  liquid_fund: "mutual_fund",
  debt_fund: "mutual_fund",
  index_fund: "mutual_fund",
  flexi_mf: "mutual_fund",
  elss: "mutual_fund",
  midsmall: "mutual_fund",
  etf: "demat_equity",
  stocks: "demat_equity",
  gold_etf: "demat_equity",
  tbill: "gsec",
  gov_bond: "gsec",
  sgb: "gsec",
  ppf: "ppf",
  nps: "nps",
};

const KYC = ["PAN card", "Aadhaar (for e-KYC)", "Bank account in your own name", "Photograph and signature"];

export const PLATFORMS: Platform[] = [
  /* ------------------------------------------------------------- banks */
  {
    id: "sbi",
    name: "State Bank of India",
    kind: "bank",
    country: "IN",
    products: ["savings", "fd", "rd", "ppf", "scss", "nps"],
    regulator: "Scheduled commercial bank licensed by the Reserve Bank of India",
    verify: "Listed in the RBI's directory of scheduled commercial banks",
    opening: ["Existing SBI account, or branch/online account opening", ...KYC],
    feeModel:
      "No charge to open a deposit. Breaking a deposit early normally reduces the interest rate. Check the current schedule of charges before committing.",
    ease: "moderate",
    withdrawal: "Deposits can be closed early at a branch or in net banking, usually with an interest penalty.",
    url: "https://sbi.co.in",
    note: "Also one of the banks authorised to open PPF and NPS accounts.",
  },
  {
    id: "hdfc",
    name: "HDFC Bank",
    kind: "bank",
    country: "IN",
    products: ["savings", "fd", "rd", "ppf", "nps"],
    regulator: "Scheduled commercial bank licensed by the Reserve Bank of India",
    verify: "Listed in the RBI's directory of scheduled commercial banks",
    opening: ["Existing account, or online/branch account opening", ...KYC],
    feeModel: "No charge to open a deposit; premature closure usually carries an interest penalty.",
    ease: "moderate",
    withdrawal: "Close early through net banking or a branch.",
    url: "https://www.hdfcbank.com",
  },
  {
    id: "icici",
    name: "ICICI Bank",
    kind: "bank",
    country: "IN",
    products: ["savings", "fd", "rd", "ppf", "nps"],
    regulator: "Scheduled commercial bank licensed by the Reserve Bank of India",
    verify: "Listed in the RBI's directory of scheduled commercial banks",
    opening: ["Existing account, or online/branch account opening", ...KYC],
    feeModel: "No charge to open a deposit; premature closure usually carries an interest penalty.",
    ease: "moderate",
    withdrawal: "Close early through net banking or a branch.",
    url: "https://www.icicibank.com",
  },
  {
    id: "axis",
    name: "Axis Bank",
    kind: "bank",
    country: "IN",
    products: ["savings", "fd", "rd", "ppf", "nps"],
    regulator: "Scheduled commercial bank licensed by the Reserve Bank of India",
    verify: "Listed in the RBI's directory of scheduled commercial banks",
    opening: ["Existing account, or online/branch account opening", ...KYC],
    feeModel: "No charge to open a deposit; premature closure usually carries an interest penalty.",
    ease: "moderate",
    withdrawal: "Close early through net banking or a branch.",
    url: "https://www.axisbank.com",
  },

  /* ------------------------------------------- brokers & MF platforms */
  {
    id: "zerodha",
    name: "Zerodha",
    kind: "broker",
    country: "IN",
    products: ["stocks", "etf", "gold_etf", "index_fund", "flexi_mf", "elss", "midsmall", "debt_fund", "liquid_fund"],
    regulator: "SEBI-registered stockbroker; member of NSE and BSE",
    verify: "Check the registration number on SEBI's intermediary list, and on the broker's own site footer",
    opening: ["Demat and trading account", ...KYC, "In-person verification, usually done online"],
    feeModel:
      "Brokerage differs by segment, and exchange charges and taxes apply on top. Mutual funds through its Coin platform are direct plans. Read the provider's own charges page — it is the only accurate source.",
    ease: "simple",
    withdrawal: "Sell on the exchange; proceeds reach your bank on the exchange settlement cycle.",
    url: "https://zerodha.com",
    feesUrl: "https://zerodha.com/charges",
    note: "Coin is Zerodha's mutual fund platform, used with the same login.",
  },
  {
    id: "groww",
    name: "Groww",
    kind: "broker",
    country: "IN",
    products: ["stocks", "etf", "gold_etf", "index_fund", "flexi_mf", "elss", "midsmall", "debt_fund", "liquid_fund"],
    regulator: "SEBI-registered stockbroker and AMFI-registered mutual fund distributor; CDSL depository participant",
    verify: "Check the registration number on SEBI's intermediary list, and AMFI's distributor list",
    opening: ["Demat and trading account for stocks; mutual funds need KYC only", ...KYC],
    feeModel:
      "Brokerage differs by segment, with exchange charges and taxes on top. Check the provider's own charges page.",
    ease: "simple",
    withdrawal: "Redeem or sell in the app; money returns to the linked bank account.",
    url: "https://groww.in",
    note: "Often the simplest starting point for someone buying their first mutual fund.",
  },
  {
    id: "upstox",
    name: "Upstox",
    kind: "broker",
    country: "IN",
    products: ["stocks", "etf", "gold_etf", "index_fund", "flexi_mf", "elss", "midsmall"],
    regulator: "SEBI-registered stockbroker; exchange member",
    verify: "Check the registration number on SEBI's intermediary list",
    opening: ["Demat and trading account", ...KYC],
    feeModel: "Brokerage differs by segment, plus exchange charges and taxes. Check the provider's own charges page.",
    ease: "simple",
    withdrawal: "Sell on the exchange; proceeds settle to your bank account.",
    url: "https://upstox.com",
  },
  {
    id: "angelone",
    name: "Angel One",
    kind: "broker",
    country: "IN",
    products: ["stocks", "etf", "gold_etf", "index_fund", "flexi_mf", "elss", "midsmall"],
    regulator: "SEBI-registered stockbroker; exchange member",
    verify: "Check the registration number on SEBI's intermediary list",
    opening: ["Demat and trading account", ...KYC],
    feeModel:
      "Brokerage differs by segment, plus exchange charges and taxes. Research and advisory services may carry their own terms. Check the provider's own charges page.",
    ease: "simple",
    withdrawal: "Sell on the exchange; proceeds settle to your bank account.",
    url: "https://www.angelone.in",
  },
  {
    id: "kuvera",
    name: "Kuvera",
    kind: "mf_platform",
    country: "IN",
    products: ["index_fund", "flexi_mf", "elss", "midsmall", "debt_fund", "liquid_fund"],
    regulator: "AMFI-registered mutual fund distributor",
    verify: "Check the ARN on AMFI's distributor list",
    opening: ["Mutual fund KYC only — no demat account needed", ...KYC],
    feeModel:
      "Offers direct plans, which carry no distributor commission inside the fund. The fund's own expense ratio still applies. Check the platform's current terms.",
    ease: "simple",
    withdrawal: "Redeem in the app; proceeds go to the registered bank account.",
    url: "https://kuvera.in",
    note: "Funds only — no stocks. Direct plans mean a lower expense ratio than regular plans.",
  },

  /* ------------------------------------------------ government routes */
  {
    id: "rbi_retail_direct",
    name: "RBI Retail Direct",
    kind: "government",
    country: "IN",
    products: ["tbill", "gov_bond", "sgb"],
    regulator: "Operated by the Reserve Bank of India",
    verify: "Reached only through the Reserve Bank of India's own website — never through a search advert",
    opening: [
      "Retail Direct Gilt (RDG) account with the RBI",
      "PAN",
      "Officially Valid Document for KYC",
      "Bank account, email and mobile number",
      "Nomination details are required at opening",
    ],
    feeModel:
      "The RBI publishes the costs of opening and maintaining an RDG account in its own Retail Direct FAQ. Read that rather than any third-party summary.",
    ease: "involved",
    withdrawal:
      "Hold to maturity, or sell in the secondary market through the portal. Secondary market liquidity varies by security.",
    url: "https://website.rbi.org.in/web/rbi/debt-management/other-links/retail-direct",
    note: "Buy government securities directly from the RBI, with no broker in between. Open the portal from the RBI page linked here, so you know you are on the real one.",
  },
  {
    id: "india_post",
    name: "India Post",
    kind: "post_office",
    country: "IN",
    products: ["ppf", "rd", "fd", "scss"],
    regulator: "Department of Posts, Government of India",
    verify: "Government domain; visit a post office branch to confirm anything you are unsure about",
    opening: ["Post Office Savings Account at a branch", ...KYC],
    feeModel: "Small savings schemes carry no platform fee. Rates are set by the government and revised quarterly.",
    ease: "involved",
    withdrawal: "Handled at the post office branch; each scheme has its own rules and penalties.",
    url: "https://www.indiapost.gov.in",
    note: "Useful where there is no convenient bank branch, and for small savings schemes generally.",
  },
];

/* SEBI's own intermediary lookup — the right way to check a broker is real,
   rather than trusting any list, this one included. */
export const SEBI_LOOKUP = "https://www.sebi.gov.in/intermediaries.html";
export const AMFI_LOOKUP = "https://www.amfiindia.com";

export function platformsFor(productId: string, country: string): Platform[] {
  if (country !== "IN") return [];
  return PLATFORMS.filter((p) => p.products.includes(productId));
}

/* Ranked by how well the provider suits this user — never by any commercial
   arrangement, because there are none. Direct/low-cost routes and government
   channels rank above general-purpose ones for the products they serve. */
export function rankPlatforms(list: Platform[], opts: { preferNoLockIn?: boolean; wantsSimple: boolean }): Platform[] {
  const score = (p: Platform) => {
    let s = 0;
    if (p.kind === "government") s += 3;          // no intermediary, no commission
    if (p.kind === "mf_platform") s += 2;         // direct plans
    if (p.ease === "simple") s += opts.wantsSimple ? 2 : 1;
    if (p.ease === "involved") s -= 1;
    if (p.feesUrl) s += 1;                        // publishes charges plainly
    return s;
  };
  return [...list].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}
