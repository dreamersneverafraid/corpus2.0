/* How to invest — the process, per product family.
 *
 * These are educational steps, not instructions to transact. Nothing here
 * asks for an OTP, PIN, password or card detail, and the app never carries
 * out a transaction: every step ends at the provider's own authorised
 * channel, where the user acts for themselves.
 *
 * Steps describe process, not prices. Where a number would be needed, the
 * step says to read it on the provider's page instead. */

import type { ProcessFamily } from "./platforms";

export type Step = { title: string; detail: string };

export type Guide = {
  family: ProcessFamily;
  label: string;
  intro: string;
  steps: Step[];
  /** Things that catch people out, specific to this product family. */
  watch: string[];
};

const KYC_STEP: Step = {
  title: "Complete KYC once",
  detail:
    "PAN and Aadhaar-based verification, done online in most cases. KYC is shared across the industry, so once it is done for one regulated provider you usually do not repeat it for the next.",
};

export const GUIDES: Record<ProcessFamily, Guide> = {
  deposit: {
    family: "deposit",
    label: "Fixed and recurring deposits",
    intro:
      "A deposit is opened with the bank or post office itself. There is no market and no broker — you are lending to the institution at an agreed rate.",
    steps: [
      { title: "Compare the rate across banks", detail: "Rates differ meaningfully between banks and by tenure. Check each bank's own deposit rates page on the day you invest, not a summary elsewhere." },
      { title: "Check deposit insurance", detail: "Bank deposits in India are insured up to a limit per depositor per bank by DICGC. If you are placing a large sum, splitting across banks keeps more of it inside that cover." },
      { title: "Pick the tenure deliberately", detail: "Match the maturity to when you actually need the money. Breaking a deposit early almost always costs you part of the interest." },
      { title: "Choose the interest payout", detail: "Cumulative reinvests the interest and pays at maturity; non-cumulative pays out monthly or quarterly as income. Cumulative compounds, so it ends higher." },
      { title: "Open it", detail: "Through net banking or the bank's app if you already have an account, otherwise at a branch. A new bank means full KYC first." },
      { title: "Read the premature withdrawal rule before confirming", detail: "The penalty is a reduction in the rate, and it varies by bank and tenure. Know it now rather than when you need the money." },
      { title: "Note the tax treatment", detail: "Interest is taxable as income at your slab, and tax may be deducted at source. Plan for it so the after-tax return is not a surprise." },
    ],
    watch: [
      "A higher rate from a small or co-operative bank is compensation for higher risk, not a free gift.",
      "Corporate deposits are not bank deposits and are not covered by deposit insurance.",
      "Interest is taxed every year as it accrues, even on a cumulative deposit that pays nothing until maturity.",
    ],
  },

  mutual_fund: {
    family: "mutual_fund",
    label: "Mutual funds",
    intro:
      "You can buy funds through a platform, or direct from the fund house. You do not need a demat account for most funds — only KYC.",
    steps: [
      { title: "Pick a regulated platform", detail: "An AMFI-registered distributor or a SEBI-registered broker. You can also buy direct on the fund house's own website." },
      KYC_STEP,
      { title: "Choose direct over regular, if offered", detail: "Direct plans carry no distributor commission inside the fund, so the expense ratio is lower and more of the return stays with you. Same fund, same manager, same portfolio." },
      { title: "Read the scheme document", detail: "Check the fund's objective, what it actually holds, its expense ratio, its exit load and its risk level. The factsheet and the Scheme Information Document are published by the fund house." },
      { title: "Decide SIP or lump sum", detail: "A SIP invests a fixed amount monthly and spreads your entry price over time. A lump sum puts everything in at one price. Neither is automatically better; a SIP is easier to stick with." },
      { title: "Enter the amount and confirm the mandate", detail: "For a SIP you authorise a recurring debit. Review the date and amount before approving it with your bank." },
      { title: "Check the exit load and tax before you will need the money", detail: "Many equity funds charge an exit load if you redeem within a year, and capital gains tax depends on how long you hold." },
    ],
    watch: [
      "Past returns in a fund's advertisement say nothing reliable about future returns.",
      "A fund with a lower expense ratio keeps a compounding advantage over decades.",
      "Stopping a SIP during a market fall locks in the loss — the falling price is when the SIP is doing its job.",
    ],
  },

  demat_equity: {
    family: "demat_equity",
    label: "Stocks and exchange-traded funds",
    intro:
      "Anything traded on an exchange needs a demat account, which holds the securities, and a trading account, which places the orders.",
    steps: [
      { title: "Open a demat and trading account", detail: "With a SEBI-registered broker who is a member of NSE or BSE. The demat account sits with a depository (NSDL or CDSL) and the broker is your access to it." },
      KYC_STEP,
      { title: "Verify the broker independently", detail: "Look up the broker's registration number on SEBI's own intermediary list. Do not rely on the broker's own claim, or on any list — including this app's." },
      { title: "Add money to the trading account", detail: "Transfer from your own bank account only. A regulated broker never asks you to pay into a personal account." },
      { title: "Find the security and read it first", detail: "For an ETF, check which index it tracks, its expense ratio and how actively it trades — a thin ETF can have a wide gap between buying and selling price." },
      { title: "Understand order types", detail: "A market order fills at whatever the next price is. A limit order fills only at your price or better. On anything thinly traded, a limit order protects you from a bad fill." },
      { title: "Place the order and check the contract note", detail: "After it executes, the broker sends a contract note showing the price, brokerage, exchange charges and taxes. Read it — it is how you learn what a trade actually costs." },
    ],
    watch: [
      "Brokerage is not the only cost: exchange fees, stamp duty and transaction taxes apply on top.",
      "A single stock can lose most of its value permanently. A fund cannot in the same way, because it holds many.",
      "Intraday trading and F&O are a different activity from investing, with far higher risk of loss.",
    ],
  },

  gsec: {
    family: "gsec",
    label: "Government securities",
    intro:
      "Treasury bills, dated government bonds and state development loans can be bought directly from the RBI, with no broker in between.",
    steps: [
      { title: "Open a Retail Direct Gilt account with the RBI", detail: "Reach the portal from the Reserve Bank of India's own website. Government schemes are a common target for look-alike sites, so never arrive through a search advert." },
      { title: "Have your documents ready", detail: "PAN, an officially valid document for KYC, a bank account, email and mobile number. Nomination details are required when the account is opened." },
      { title: "Learn the auction calendar", detail: "New securities are issued through periodic primary auctions. The RBI publishes the calendar in advance." },
      { title: "Decide primary auction or secondary market", detail: "In a primary auction you bid for a new issue. In the secondary market you buy an existing security from another holder, at the prevailing price." },
      { title: "Place a non-competitive bid", detail: "Retail investors normally bid non-competitively, which means you accept the cut-off yield set by the auction rather than naming your own." },
      { title: "Hold to maturity, or sell", detail: "Held to maturity, you receive the coupon and your principal back. Sold early, the price depends on where interest rates have moved — it can be below what you paid." },
    ],
    watch: [
      "Government securities carry no credit risk, but their price still falls when interest rates rise.",
      "Secondary market liquidity can be thin, so selling early is not always quick or at a good price.",
      "Sovereign Gold Bonds have not had regular fresh issues since 2024 — check whether one is actually open before planning around it.",
    ],
  },

  ppf: {
    family: "ppf",
    label: "Public Provident Fund",
    intro:
      "A 15-year government-backed account opened at a bank or post office. Contributions, interest and maturity are all tax-exempt.",
    steps: [
      { title: "Choose a bank or post office", detail: "PPF accounts are opened at authorised banks or at a post office. Pick one whose online access you will actually use for 15 years." },
      { title: "Check eligibility", detail: "One account per person. A guardian may open one for a minor, but the combined contribution limit still applies across accounts." },
      { title: "Open the account", detail: "Online through net banking at most authorised banks, otherwise at a branch with PAN, Aadhaar and a photograph." },
      { title: "Plan the annual contribution", detail: "There is a minimum to keep the account active and a maximum per financial year. The current limits are published by the government — check them rather than assuming." },
      { title: "Contribute early in the year", detail: "Interest is calculated on the lowest balance between the 5th and the end of each month, so money paid in early earns for longer." },
      { title: "Know the liquidity rules before you commit", detail: "The term is 15 years. Partial withdrawal becomes available from year 7, and a loan against the balance from year 3." },
    ],
    watch: [
      "The rate is reset by the government each quarter — it is not fixed for the full 15 years.",
      "Money is genuinely locked. Do not use PPF for anything you may need within a decade.",
      "Missing the yearly minimum makes the account dormant, and reviving it costs a penalty.",
    ],
  },

  nps: {
    family: "nps",
    label: "National Pension System",
    intro:
      "A low-cost retirement account regulated by PFRDA. You choose the asset mix and the pension fund manager, and the money is locked until retirement.",
    steps: [
      { title: "Open through a bank or an online point of presence", detail: "You receive a Permanent Retirement Account Number (PRAN) that stays with you for life, whatever your job." },
      { title: "Choose Tier I or Tier II", detail: "Tier I is the retirement account with the tax benefits and the lock-in. Tier II is a voluntary account with no lock-in and no extra deduction." },
      { title: "Pick active or auto choice", detail: "Active means you set the split across equity, corporate debt and government bonds yourself. Auto shifts the mix away from equity automatically as you age." },
      { title: "Pick a pension fund manager", detail: "Several are approved, and you can change later. Costs are among the lowest of any managed product in India." },
      { title: "Contribute and claim the deduction", detail: "An additional deduction is available on Tier I contributions under section 80CCD(1B), over and above the usual 80C limit. Confirm the current rules for your tax regime." },
      { title: "Understand the exit rules before you start", detail: "At retirement a portion can be withdrawn as a lump sum and the remainder must buy an annuity, which is taxed as income when received." },
    ],
    watch: [
      "NPS returns are market-linked and not guaranteed, despite it being a government scheme.",
      "The compulsory annuity at exit is the part people most often overlook.",
      "The extra tax deduction only helps under the old tax regime — check which regime you are in.",
    ],
  },

  gold: {
    family: "gold",
    label: "Gold",
    intro: "Gold is held as an exchange-traded fund, a gold fund, or a sovereign bond. Physical gold carries making charges and storage risk.",
    steps: [
      { title: "Decide the form", detail: "A gold ETF needs a demat account and tracks the price closely. A gold fund can be bought like any mutual fund without demat. A Sovereign Gold Bond pays interest on top of the price, but has a long tenor." },
      { title: "Check whether an SGB issue is actually open", detail: "Fresh tranches have not been issued regularly since 2024. If none is open, the secondary market is the only route and it can be thinly traded." },
      { title: "Open the right account", detail: "Demat and trading for an ETF or a listed bond; mutual fund KYC alone for a gold fund." },
      { title: "Keep it a small part of the plan", detail: "Gold diversifies because it often moves differently from equity. It produces no income and can stay flat for years, so it is a stabiliser rather than an engine." },
      { title: "Buy and check the spread", detail: "On a thinly traded gold ETF the gap between buying and selling price matters more than the expense ratio. A limit order helps." },
    ],
    watch: [
      "Gold pays no dividend or interest — the return is only the price change, except for SGBs.",
      "Digital gold sold outside the exchange is not regulated the same way as an ETF or an SGB.",
      "Jewellery is not an investment: making charges and purity loss come straight out of the return.",
    ],
  },
};

/* The educational checklist. These are things the user learns and checks —
   none of them claims that any money has moved. */
export const JOURNEY_STEPS = [
  { id: "researched", label: "Researched this investment option" },
  { id: "compared", label: "Compared at least two providers" },
  { id: "eligible", label: "Checked that I am eligible" },
  { id: "documents", label: "Understood the documents I need" },
  { id: "fees", label: "Read the provider's own fees page" },
  { id: "tax", label: "Understood the tax treatment" },
  { id: "exit", label: "Understood how to get the money out" },
  { id: "process", label: "Understood the investing process end to end" },
];

/* Age and eligibility notes that change what a user may actually do. */
export function eligibilityNotes(age: number, family: ProcessFamily): string[] {
  const out: string[] = [];
  if (age < 18) {
    out.push(
      "You are under 18, so these accounts are opened and operated by a parent or guardian on your behalf. That is a legal requirement, not an obstacle to work around.",
    );
    if (family === "demat_equity") {
      out.push("A minor's demat account can hold securities but cannot be used for intraday trading or derivatives.");
    }
    if (family === "ppf") out.push("A guardian may open a PPF account for a minor, within the combined contribution limit.");
    if (family === "nps") out.push("NPS has its own minimum entry age — check the current rule before planning around it.");
  }
  if (age >= 60 && family === "deposit") {
    out.push("At 60 and over you are usually eligible for a higher senior-citizen deposit rate, and for the Senior Citizens' Savings Scheme.");
  }
  if (age > 65 && family === "nps") {
    out.push("NPS entry closes at an upper age limit — confirm whether you are still eligible before counting on it.");
  }
  return out;
}
