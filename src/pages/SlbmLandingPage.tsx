import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, ChevronUp, Info } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { SafetyCard } from "@/components/SafetyCard";
import { EarnVsGiveUpCard } from "@/components/EarnVsGiveUpCard";
import { EarningsEstimator } from "@/components/EarningsEstimator";
import { HeroTicketPreview } from "@/components/HeroTicketPreview";
import { HowItWorksAct } from "@/components/HowItWorksAct";
import { InverseCalculatorBand } from "@/components/InverseCalculatorBand";
import { AnimatedINRRange } from "@/components/AnimatedINR";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";
import { TENURE_OPTIONS } from "@/mocks/holdings";

const FAQ_ITEMS = [
  {
    q: "Is it safe to lend my shares?",
    a: "Your shares stay yours. Every SLBM contract is settled through the exchange's clearing corporation, which guarantees settlement and collects collateral from the borrower.",
  },
  {
    q: "What do I give up while shares are on loan?",
    a: "You cannot sell or pledge the lent shares until the tenure ends or an early recall settles, and you do not hold voting rights during that period.",
  },
  {
    q: "What if no one borrows my shares?",
    a: "Your order stays Pending until a borrower matches. If no borrower matches before the window closes, nothing is locked and you can lower your fee, set an alert, or cancel anytime.",
  },
  {
    q: "Can I get my shares back early if I need to sell?",
    a: "Yes, you can submit a recall request from My Lending. Shares typically return in T+2 settlement days, and you keep the fee earned up to recall settlement.",
  },
  {
    q: "How is lending income taxed?",
    a: "Tax treatment depends on your individual tax profile and prevailing income tax rules. v1 shows this static note only; consult a tax advisor for filing.",
  },
  {
    q: "Who is the borrower?",
    a: "Borrowers are typically institutional or active market participants (e.g., for arbitrage or short covering) interacting via the exchange clearing corporation — never directly with you.",
  },
];

const SETTLEMENT_LOGOS = [
  "Exchange (Placeholder)",
  "Clearing Corp (Placeholder)",
  "CDSL (Placeholder)",
  "NSDL (Placeholder)",
  "Nubra OMS (Placeholder)",
  "DP Custody (Placeholder)",
];

export function SlbmLandingPage() {
  const [searchParams] = useSearchParams();
  const focusedStock = searchParams.get("stock") ?? undefined;
  const { holdings, demoNoEligible, setDemoNoEligible } = useSlbmStore();
  const [openFaqs, setOpenFaqs] = useState<number[]>([0]);
  const [notifyRequested, setNotifyRequested] = useState(false);

  useEffect(() => {
    track("slbm_landing_viewed", { focusedStock: focusedStock ?? "all" });
  }, [focusedStock]);

  const eligibleHoldings = useMemo(
    () =>
      demoNoEligible
        ? []
        : holdings.filter((h) => h.eligible && h.totalQty - h.pledgedQty > 0),
    [holdings, demoNoEligible]
  );

  const heroTotals = useMemo(() => {
    let low = 0;
    let high = 0;
    let shares = 0;
    let ts = "As of today";
    for (const h of eligibleHoldings) {
      const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
      const est = estimateEarnings(freeQty, h.price, h.feeBandPct, 90);
      low += est.low;
      high += est.high;
      shares += freeQty;
      ts = est.timestamp;
    }
    return { low, high, shares, ts };
  }, [eligibleHoldings]);

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      {/* 1. Header */}
      <AppHeader />

      <main className="flex-1">
        {/* 2. Hero (--ground-alt + subtle ledger-grid texture) */}
        <section className="bg-ground-alt ledger-grid-bg band-pad">
          <div className="container-page">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Display headline + personalised copy + actions */}
              <div className="lg:col-span-7 space-y-6">
                <h1 className="text-display text-text">
                  Earn a fee
                  <br />
                  on shares
                  <br />
                  you hold.
                </h1>

                {eligibleHoldings.length > 0 ? (
                  <div className="bg-ground p-5 max-w-xl border border-text">
                    <div className="text-small text-text-3 mb-1">
                      Personalised estimate · {heroTotals.shares} eligible
                      shares
                    </div>
                    <p className="font-display font-semibold text-xl text-text">
                      Your eligible shares could earn about{" "}
                      <span className="font-mono">
                        <AnimatedINRRange
                          low={heroTotals.low}
                          high={heroTotals.high}
                        />
                      </span>{" "}
                      over 3 months
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-3">
                      <span>Estimate, not guaranteed</span>
                      <span>{heroTotals.ts}</span>
                    </div>
                  </div>
                ) : (
                  /* F6: Empty state for users with no eligible shares */
                  <div className="bg-ground p-6 max-w-xl space-y-4 border border-text">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 shrink-0 mt-0.5 text-text" aria-hidden="true" />
                      <div>
                        <h2 className="text-h2">
                          No eligible shares in your holdings right now
                        </h2>
                        <p className="text-small text-text-2 mt-1">
                          Only unpledged stocks on the exchange SLBM list can be
                          lent. Examples of eligible stocks: RELIANCE, INFY,
                          HDFCBANK, ITC.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setNotifyRequested(true)}
                        className="btn-primary"
                      >
                        {notifyRequested
                          ? "We will notify you"
                          : "Notify me when eligible"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoNoEligible(false)}
                        className="btn-secondary"
                      >
                        Restore sample holdings
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <a href="#eligible-shares" className="btn-primary">
                    <span>See my eligible shares</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a href="#process" className="btn-secondary bg-ground/60">
                    How it works
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-small text-text-2">
                  <span>
                    Clearing-corporation settled · Borrower posts collateral ·
                    Shares stay yours
                  </span>
                  <IllustrativeTag />
                </div>
              </div>

              {/* Right: Live cycling browser-framed ticket + earnings accrual step chart */}
              <div className="lg:col-span-5">
                <HeroTicketPreview holdings={holdings} />
              </div>
            </div>

            {/* Key numbers below hero */}
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-ground p-6 border border-text">
                <div className="text-small text-text-3 mb-1">
                  Est. 3-month earnings
                </div>
                <div className="text-figure font-mono text-text">
                  {eligibleHoldings.length > 0 ? (
                    <AnimatedINRRange
                      low={heroTotals.low}
                      high={heroTotals.high}
                    />
                  ) : (
                    "₹0"
                  )}
                </div>
                <div className="text-small text-text-3 mt-1">
                  Across {eligibleHoldings.length} eligible stocks · Not guaranteed
                </div>
              </div>

              <div className="bg-ground p-6 border border-text">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-small text-text-3">
                    Recommended tenure
                  </span>
                  <IllustrativeTag />
                </div>
                <div className="text-figure font-mono text-text">3 months</div>
                <div className="text-small text-text-3 mt-1">
                  90-day series · Early recall available
                </div>
              </div>

              <div className="bg-ground p-6 border border-text">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-small text-text-3">Ownership</span>
                  <IllustrativeTag />
                </div>
                <div className="text-figure font-mono text-text">100% yours</div>
                <div className="text-small text-text-3 mt-1">
                  Shares return to your demat at maturity
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Logo cloud (--ground-inverse) */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page">
            <div className="flex flex-wrap items-center gap-2 text-small text-text-inverse/80 mb-6">
              <span>
                How lending is settled — 6 placeholder settlement participants
              </span>
              <IllustrativeTag inverse />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {SETTLEMENT_LOGOS.map((label) => (
                <div
                  key={label}
                  className="border border-text-inverse/40 px-3 py-4 text-center font-mono text-small text-text-inverse"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Feature 1 + Eligible shares list (--ground) */}
        <section className="bg-ground band-pad">
          <div className="container-page space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-3">
                <div className="text-small uppercase tracking-wider text-text-3">
                  01 · Your numbers first
                </div>
                <h2 className="text-h1">
                  See rupees on your own shares, not abstract percentages
                </h2>
                <p className="text-base text-text-2">
                  Pick any eligible holding and tenure to see an illustrative
                  earnings range before you ever open an order ticket.
                </p>
              </div>
              <div className="lg:col-span-7">
                {eligibleHoldings.length > 0 ? (
                  <EarningsEstimator
                    holdings={holdings}
                    initialSymbol={focusedStock}
                  />
                ) : (
                  <div className="bg-surface p-6 text-small text-text-3">
                    Estimator is unavailable when you have 0 eligible shares.
                  </div>
                )}
              </div>
            </div>

            {/* Eligible shares list */}
            <div id="eligible-shares">
              <h3 className="text-h2 mb-4">Your eligible shares</h3>
              {eligibleHoldings.length === 0 ? (
                <div className="bg-surface p-6 text-base text-text-2">
                  No eligible holdings found. Turn off F6 in Demo controls or
                  restore sample holdings above.
                </div>
              ) : (
                <div className="space-y-3">
                  {eligibleHoldings.map((h) => {
                    const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
                    const est = estimateEarnings(
                      freeQty,
                      h.price,
                      h.feeBandPct,
                      90
                    );
                    const isFocused =
                      focusedStock?.toUpperCase() === h.symbol.toUpperCase();
                    return (
                      <div
                        key={h.symbol}
                        className={`bg-surface row-lift p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isFocused ? "border-2 border-text" : ""
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-h2">{h.symbol}</span>
                            <span className="text-small text-text-3">
                              {h.name}
                            </span>
                          </div>
                          <div className="text-small text-text-2 mt-1 font-mono">
                            {freeQty} free shares · LTP {formatINR(h.price)} ·{" "}
                            {h.demandLabel}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          <div className="text-left sm:text-right">
                            <div className="text-small text-text-3">
                              Est. 3m earnings
                            </div>
                            <div className="font-mono font-medium text-base">
                              {est.formattedRange}
                            </div>
                          </div>
                          <Link
                            to={`/slbm/lend/${h.symbol}`}
                            onClick={() =>
                              track("slbm_lend_tapped", {
                                symbol: h.symbol,
                                source: "eligible_list",
                              })
                            }
                            className="btn-primary"
                          >
                            Lend
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. How lending works act (--ground-alt + ledger grid) */}
        <HowItWorksAct />

        {/* 6. Interactive Calculator band (--ground-inverse) */}
        <InverseCalculatorBand holdings={holdings} />

        {/* 7. Risk next to reward + Three decisions only (--ground) */}
        <section className="bg-ground band-pad">
          <div className="container-page space-y-16">
            <div className="space-y-6">
              <div className="max-w-2xl space-y-2">
                <div className="text-small uppercase tracking-wider text-text-3">
                  02 · Risk next to reward
                </div>
                <h2 className="text-h1">
                  Know what you earn and what you give up upfront
                </h2>
              </div>
              <SafetyCard />
              <EarnVsGiveUpCard />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 bg-surface p-6 border border-hairline flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-small text-text-3">
                  <span>Placeholder: photo to come</span>
                  <IllustrativeTag variant="badge" />
                </div>
                {/* Geometric square ledger SVG artwork (no fake photos) */}
                <svg
                  viewBox="0 0 420 120"
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Three-decision order ticket geometric diagram"
                >
                  <desc>
                    Three equal square blocks representing Quantity, Tenure, and
                    Fee decisions.
                  </desc>
                  <rect x="0" y="10" width="128" height="100" fill="#f4f1ea" stroke="#000000" strokeWidth="1" />
                  <rect x="146" y="10" width="128" height="100" fill="#b9dbfd" stroke="#000000" strokeWidth="1.5" />
                  <rect x="292" y="10" width="128" height="100" fill="#f4f1ea" stroke="#000000" strokeWidth="1" />
                  <text x="16" y="40" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#4c4c4c">01</text>
                  <text x="16" y="68" fontSize="16" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif" fill="#000000">Quantity</text>
                  <text x="162" y="40" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#323232">02</text>
                  <text x="162" y="68" fontSize="16" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif" fill="#000000">Tenure</text>
                  <text x="308" y="40" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#4c4c4c">03</text>
                  <text x="308" y="68" fontSize="16" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif" fill="#000000">Fee</text>
                </svg>
                <div className="text-small text-text-2">
                  The order ticket asks only 3 things: quantity in lots, tenure,
                  and fee preference.
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="text-small uppercase tracking-wider text-text-3">
                  03 · Three decisions only
                </div>
                <h2 className="text-h1">
                  Smart defaults so your first lend takes under a minute
                </h2>
                <p className="text-base text-text-2">
                  Quantity defaults to your maximum free shares, tenure defaults
                  to 3 months, and fee defaults to market-based.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Testimonials (--ground-inverse): Fictional sample quotes */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page">
            <div className="text-small text-text-inverse/80 mb-6">
              Fictional sample quotes (illustrative placeholders — not real
              customers)
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 border border-text-inverse/30 p-6 flex flex-col justify-between">
                <p className="font-display text-2xl leading-snug mb-6">
                  &ldquo;I&apos;ve held RELIANCE for four years. Seeing the
                  exact rupee estimate next to what I give up made it an easy
                  decision.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 border border-text-inverse/50 flex items-center justify-center text-[11px] text-center">
                    Avatar
                  </div>
                  <div className="text-small">
                    <div className="font-medium">
                      A. Mehta [Fictional sample]
                    </div>
                    <div className="text-text-inverse/70">
                      Long-term investor · Placeholder
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 border border-text-inverse/30 p-6 flex flex-col justify-between">
                <p className="text-base mb-6">
                  &ldquo;When my first order didn&apos;t match immediately, the
                  status screen told me why and suggested a lower fee.&rdquo;
                </p>
                <div className="text-small text-text-inverse/80">
                  R. Nair [Fictional sample]
                </div>
              </div>

              <div className="lg:col-span-3 border border-text-inverse/30 p-6 flex flex-col justify-between">
                <p className="text-base mb-6">
                  &ldquo;No jargon wall. Three choices and a plain summary
                  before I confirmed.&rdquo;
                </p>
                <div className="text-small text-text-inverse/80">
                  S. Kulkarni [Fictional sample]
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Pricing / Tenure options (--ground) */}
        <section className="bg-ground band-pad">
          <div className="container-page">
            <div className="max-w-2xl mb-8">
              <div className="flex items-center gap-2 text-small uppercase tracking-wider text-text-3 mb-2">
                <span>Tenure tiers &amp; charges</span>
                <IllustrativeTag variant="badge" />
              </div>
              <h2 className="text-h1 mb-2">Pick a lending duration</h2>
              <p className="text-base text-text-2">
                Platform service fee is illustrative (₹0 placeholder). Choose
                the tenure that fits how long you plan to hold.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TENURE_OPTIONS.map((opt) => (
                <div
                  key={opt.months}
                  className={`bg-surface p-6 flex flex-col justify-between ${
                    opt.recommended ? "border-2 border-text" : "border border-hairline"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-h2">{opt.label}</h3>
                      {opt.recommended && (
                        <span className="inline-block text-[14px] font-mono font-medium px-2 py-0.5 border border-accent bg-ground text-text">
                          Recommended
                        </span>
                      )}
                    </div>
                    <div className="text-small text-text-3 mb-4 font-mono">
                      Series: {opt.series}
                    </div>
                    <ul className="space-y-2 text-small text-text-2 mb-6">
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{opt.days} days lock-in</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Early recall available (T+2)</span>
                      </li>
                    </ul>
                  </div>

                  <Link
                    to={`/slbm/lend/${eligibleHoldings[0]?.symbol ?? "RELIANCE"}`}
                    className={
                      opt.recommended
                        ? "btn-primary w-full"
                        : "btn-secondary w-full"
                    }
                  >
                    Lend for {opt.label}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. FAQ (--ground-alt): 6 multi-open accordions */}
        <section id="faq" className="bg-ground-alt band-pad">
          <div className="container-page">
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <h2 className="text-h1">Frequently asked questions</h2>
              <IllustrativeTag variant="badge" />
            </div>
            <div className="space-y-3 max-w-4xl">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqs.includes(idx);
                return (
                  <div key={item.q} className="bg-ground border border-hairline">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="w-full p-5 text-left flex items-center justify-between gap-4 min-h-[44px]"
                    >
                      <span className="font-display font-semibold text-lg text-text">
                        {item.q}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-base text-text-2">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. Closing (--ground-inverse) */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="text-h1 text-text-inverse">
                Put idle shares to work.
              </h2>
              <p className="text-base text-text-inverse/80 mt-2">
                Start with one stock and defaults you can change anytime before
                matching.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to={`/slbm/lend/${eligibleHoldings[0]?.symbol ?? "RELIANCE"}`}
                className="btn-inverse"
              >
                Start lending
              </Link>
              <Link to="/holdings" className="btn-inverse-outline">
                View holdings
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <AppFooter />
    </div>
  );
}
