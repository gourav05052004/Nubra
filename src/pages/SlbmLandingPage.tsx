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
    a: "Your beneficial ownership stays intact. Every SLBS contract is cleared through the exchange's clearing corporation, which collects borrower collateral and manages settlement & reverse-leg obligations under clearing rules.",
  },
  {
    q: "What do I give up while shares are on loan?",
    a: "You cannot sell or pledge the lent shares until the contract reverse-leg settles or an early recall completes, and you do not hold voting rights during that period.",
  },
  {
    q: "What if no one borrows my shares?",
    a: "Your order stays Pending until a borrower matches. If no borrower matches before the session closes, reserved shares are released back to your available balance and you can lower your per-share fee, set an alert, or cancel anytime.",
  },
  {
    q: "Can I get my shares back early if I need to sell?",
    a: "Yes, you can submit an early recall request from My Lending. Return timelines and fee retention are governed by exchange and clearing corporation recall rules (not instant).",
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

const SETTLEMENT_PARTICIPANTS = [
  { name: "NSE SLBS", role: "Exchange book" },
  { name: "NSCCL", role: "Clearing corp" },
  { name: "CDSL", role: "Depository" },
  { name: "NSDL", role: "Depository" },
  { name: "Nubra OMS", role: "Order routing" },
  { name: "DP Custody", role: "Demat block" },
];

const FOUR_QUESTIONS = [
  { num: "01", q: "Is it safe?", hint: "Clearing corp guaranteed", href: "#safety" },
  { num: "02", q: "What do I earn?", hint: "₹/share on your holdings", href: "#eligible-shares" },
  { num: "03", q: "What do I give up?", hint: "Lock-in & voting pause", href: "#tradeoffs" },
  { num: "04", q: "Can I get out?", hint: "Early recall via exchange", href: "#recall" },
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
        : holdings.filter((h) => h.eligible && h.availableQty > 0),
    [holdings, demoNoEligible]
  );

  const heroTotals = useMemo(() => {
    let low = 0;
    let high = 0;
    let shares = 0;
    let ts = "As of today";
    for (const h of eligibleHoldings) {
      const est = estimateEarnings(h.availableQty, h.feePerShareBand, 1);
      low += est.low;
      high += est.high;
      shares += h.availableQty;
      ts = est.timestamp;
    }
    return { low, high, shares, ts };
  }, [eligibleHoldings]);

  const defaultSeries = TENURE_OPTIONS[2];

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
        <section className="bg-ground-alt ledger-grid-bg band-pad border-b-2 border-text">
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
                  <div className="bg-ground brutal-card-lg p-5 max-w-xl">
                    <div className="text-small text-text-3 mb-1">
                      Personalised gross estimate · {heroTotals.shares} available
                      shares ({defaultSeries.label})
                    </div>
                    <p className="font-display font-semibold text-xl text-text">
                      Your available shares could earn about{" "}
                      <span className="font-mono">
                        <AnimatedINRRange
                          low={heroTotals.low}
                          high={heroTotals.high}
                        />
                      </span>{" "}
                      gross before charges
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-3">
                      <span>Estimate, not guaranteed</span>
                      <span>{heroTotals.ts}</span>
                    </div>
                  </div>
                ) : (
                  /* F6: Empty state for users with no eligible shares */
                  <div className="bg-ground brutal-card-lg p-6 max-w-xl space-y-4">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 shrink-0 mt-0.5 text-text" aria-hidden="true" />
                      <div>
                        <h2 className="text-h2">
                          No eligible shares in your holdings right now
                        </h2>
                        <p className="text-small text-text-2 mt-1">
                          Only unpledged, unreserved stocks on the exchange SLBS
                          list can be lent. Examples of eligible stocks:
                          RELIANCE, INFY, HDFCBANK, ITC.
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
                  {eligibleHoldings.length > 0 ? (
                    <a href="#eligible-shares" className="btn-primary">
                      <span>See my eligible shares</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link to="/holdings" className="btn-primary">
                      <span>View holdings</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  )}
                  <a href="#process" className="btn-secondary">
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

              {/* Right: Live cycling ticket preview (only when eligible shares exist; F6 shows consistent empty preview) */}
              <div className="lg:col-span-5">
                {eligibleHoldings.length > 0 ? (
                  <HeroTicketPreview holdings={eligibleHoldings} />
                ) : (
                  <div className="bg-ground brutal-card-lg p-6 space-y-3">
                    <div className="text-small font-mono uppercase tracking-wider text-text-3">
                      Ticket preview unavailable
                    </div>
                    <h2 className="text-h2">No lendable shares available</h2>
                    <p className="text-small text-text-2">
                      When you hold available, unpledged SLBS-eligible shares,
                      your live order preview and gross ₹/share accrual curve
                      will appear here.
                    </p>
                    <Link to="/holdings" className="btn-secondary w-full">
                      Check Holdings status
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Key numbers below hero */}
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-ground brutal-card p-6">
                <div className="text-small text-text-3 mb-1">
                  Est. gross fee ({defaultSeries.code})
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
                  {eligibleHoldings.length > 0
                    ? `Across ${eligibleHoldings.length} eligible stocks · Before charges`
                    : "No eligible shares available right now"}
                </div>
              </div>

              <div className="bg-ground brutal-card p-6">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-small text-text-3">
                    Recommended series
                  </span>
                  <IllustrativeTag />
                </div>
                <div className="text-figure font-mono text-text">
                  {defaultSeries.label}
                </div>
                <div className="text-small text-text-3 mt-1">
                  Reverse leg: {defaultSeries.reverseLegDate} · Early recall supported
                </div>
              </div>

              <div className="bg-ground brutal-card p-6">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-small text-text-3">Ownership</span>
                  <IllustrativeTag />
                </div>
                <div className="text-figure font-mono text-text">100% yours</div>
                <div className="text-small text-text-3 mt-1">
                  Shares return to your demat on reverse-leg settlement
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Settlement Infrastructure & 4-Question Narrative Strip (--ground-inverse) */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page space-y-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-small text-text-inverse/80 mb-5">
                <span>
                  How lending is settled — regulated clearing &amp; depository chain
                </span>
                <IllustrativeTag inverse />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {SETTLEMENT_PARTICIPANTS.map((p) => (
                  <div
                    key={p.name}
                    className="border-2 border-ground-alt shadow-[3px_3px_0_0_#507DBC] px-3 py-3.5 text-center"
                  >
                    <div className="font-mono font-semibold text-small text-text-inverse">
                      {p.name}
                    </div>
                    <div className="font-mono text-[13px] text-text-inverse/80 mt-0.5">
                      {p.role}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t-2 border-accent/50">
              <div className="text-small font-mono uppercase tracking-wider text-text-inverse/80 mb-3">
                Four questions answered before you lend
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FOUR_QUESTIONS.map((item) => (
                  <a
                    key={item.num}
                    href={item.href}
                    className="border-2 border-ground-alt shadow-[3px_3px_0_0_#507DBC] p-4 no-underline hover:bg-accent hover:text-ground-inverse transition-colors flex flex-col justify-between gap-2 group"
                  >
                    <div className="flex items-center justify-between text-small font-mono text-text-inverse group-hover:text-ground-inverse">
                      <span className="px-1.5 py-0.5 bg-accent text-ground-inverse border border-ground-alt font-bold">
                        {item.num}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-lg text-text-inverse group-hover:text-ground-inverse">
                        {item.q}
                      </div>
                      <div className="text-small font-mono text-text-inverse/85 group-hover:text-ground-inverse mt-0.5">
                        {item.hint}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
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
                  Pick any eligible holding and SLBS contract series to see an
                  illustrative gross ₹/share estimate before you open an order
                  ticket.
                </p>
              </div>
              <div className="lg:col-span-7">
                {eligibleHoldings.length > 0 ? (
                  <EarningsEstimator
                    holdings={eligibleHoldings}
                    initialSymbol={focusedStock}
                  />
                ) : (
                  <div className="bg-surface brutal-card p-6 text-small text-text-2 space-y-3">
                    <div className="font-display font-bold text-lg text-text">
                      Estimator unavailable
                    </div>
                    <p>
                      You currently have 0 available eligible shares to
                      estimate. Restore sample holdings or check your demat
                      portfolio.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Eligible shares list */}
            <div id="eligible-shares">
              <h3 className="text-h2 mb-4">Your eligible shares</h3>
              {eligibleHoldings.length === 0 ? (
                <div className="bg-surface brutal-card p-6 text-base text-text-2">
                  No eligible holdings available. Turn off F6 in Demo controls
                  or restore sample holdings above.
                </div>
              ) : (
                <div className="space-y-3">
                  {eligibleHoldings.map((h) => {
                    const est = estimateEarnings(
                      h.availableQty,
                      h.feePerShareBand,
                      1
                    );
                    const isFocused =
                      focusedStock?.toUpperCase() === h.symbol.toUpperCase();
                    return (
                      <div
                        key={h.symbol}
                        className={`bg-surface row-lift p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-text ${
                          isFocused
                            ? "bg-ground-alt shadow-[6px_6px_0_0_#04080F]"
                            : "shadow-[4px_4px_0_0_#04080F]"
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-h2">{h.symbol}</span>
                            <span className="text-small text-text-3">
                              {h.name}
                            </span>
                            <span className="text-[13px] font-mono px-2 py-0.5 bg-ground border-2 border-text text-text font-medium">
                              {h.demandLabel}
                            </span>
                          </div>
                          <div className="text-small text-text-2 mt-1 font-mono">
                            {h.availableQty} available
                            {h.pledgedQty > 0 ? ` · ${h.pledgedQty} pledged` : ""}
                            {h.reservedQty > 0 ? ` · ${h.reservedQty} reserved` : ""}
                            {h.lentQty > 0 ? ` · ${h.lentQty} lent` : ""} · LTP{" "}
                            {formatINR(h.price)} · Market ~₹
                            {h.marketFeePerShare.toFixed(1)}/share
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          <div className="text-left sm:text-right">
                            <div className="text-small text-text-3">
                              Est. gross fee ({defaultSeries.code})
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

        {/* 6. Risk next to reward + Three decisions only (--ground) */}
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

              {/* Question 4: Can I get out? */}
              <div
                id="recall"
                className="bg-ground-alt brutal-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-small font-mono uppercase tracking-wider bg-accent border-2 border-text px-2 py-0.5 text-text font-semibold">
                      04 · Can I get out?
                    </span>
                    <IllustrativeTag />
                  </div>
                  <h3 className="text-h2">
                    Early recall via exchange settlement rules
                  </h3>
                  <p className="text-small text-text-2">
                    Plans changed and need to sell? Submit an early recall
                    request from <strong>My Lending</strong>. Recall processing
                    and share return follow clearing corporation rules (not
                    instant; subject to compliance confirmation).
                  </p>
                </div>
                <Link to="/slbm/my-lending" className="btn-secondary shrink-0">
                  See My Lending
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 bg-surface brutal-card p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-small text-text-3 font-mono">
                  <span>Order ticket anatomy · 3 decisions only</span>
                  <IllustrativeTag variant="badge" />
                </div>
                <svg
                  viewBox="0 0 420 132"
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Three-decision order ticket geometric diagram"
                >
                  <desc>
                    Three equal square blocks representing Quantity, Series, and
                    Fee decisions with smart defaults.
                  </desc>
                  <rect x="0" y="10" width="128" height="110" fill="#DAE3E5" stroke="#04080F" strokeWidth="2" />
                  <rect x="146" y="10" width="128" height="110" fill="#507DBC" stroke="#04080F" strokeWidth="2.5" />
                  <rect x="292" y="10" width="128" height="110" fill="#A1C6EA" stroke="#04080F" strokeWidth="2" />
                  <text x="16" y="38" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#1E2D45">01</text>
                  <text x="16" y="66" fontSize="16" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif" fill="#04080F">Quantity</text>
                  <text x="16" y="96" fontSize="12" fontFamily="IBM Plex Mono, monospace" fill="#111B2B">Max avail.</text>
                  <text x="162" y="38" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#04080F">02</text>
                  <text x="162" y="66" fontSize="16" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif" fill="#04080F">Series</text>
                  <text x="162" y="96" fontSize="12" fontFamily="IBM Plex Mono, monospace" fill="#04080F">Mar 2027</text>
                  <text x="308" y="38" fontSize="13" fontFamily="IBM Plex Mono, monospace" fill="#1E2D45">03</text>
                  <text x="308" y="66" fontSize="16" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif" fill="#04080F">Fee</text>
                  <text x="308" y="96" fontSize="12" fontFamily="IBM Plex Mono, monospace" fill="#111B2B">₹/share</text>
                </svg>
                <div className="text-small text-text-2">
                  The order ticket asks only 3 things: share quantity, fixed
                  monthly series, and per-share lending fee.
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
                  Quantity defaults to your available unpledged shares, series
                  defaults to Mar 2027, and fee defaults to the illustrative
                  market rate in ₹ per share.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Contract Series & Charges (--ground-alt) */}
        <section className="bg-ground-alt band-pad border-t-2 border-text">
          <div className="container-page">
            <div className="max-w-2xl mb-8">
              <div className="flex items-center gap-2 text-small uppercase tracking-wider text-text-3 mb-2">
                <span>SLBS contract series &amp; charges</span>
                <IllustrativeTag variant="badge" />
              </div>
              <h2 className="text-h1 mb-2">Pick a monthly contract series</h2>
              <p className="text-base text-text-2">
                SLBS contracts expire on fixed monthly reverse-leg dates
                (illustrative). Brokerage, exchange, clearing &amp; DP charges
                are subject to confirmation before launch.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TENURE_OPTIONS.map((opt) => (
                <div
                  key={opt.code}
                  className={`p-6 flex flex-col justify-between ${
                    opt.recommended
                      ? "bg-ground brutal-card-lg"
                      : "bg-surface brutal-card"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-h2">{opt.label}</h3>
                      {opt.recommended && (
                        <span className="inline-block text-[14px] font-display font-semibold px-2 py-0.5 border-2 border-text bg-accent text-text">
                          Recommended
                        </span>
                      )}
                    </div>
                    <div className="text-small text-text-3 mb-4 font-mono">
                      Series: {opt.code}
                    </div>
                    <ul className="space-y-2 text-small text-text-2 mb-6">
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Reverse leg: {opt.reverseLegDate}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Early recall via exchange rules</span>
                      </li>
                    </ul>
                  </div>

                  {eligibleHoldings.length > 0 ? (
                    <Link
                      to={`/slbm/lend/${eligibleHoldings[0].symbol}?series=${opt.code}`}
                      className={
                        opt.recommended
                          ? "btn-primary w-full"
                          : "btn-secondary w-full"
                      }
                    >
                      Lend in {opt.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="btn-secondary w-full"
                    >
                      No eligible shares
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p className="text-small text-text-3 mt-4 max-w-3xl">
              Monthly series shown above follow NSE SLBS first-Tuesday
              reverse-leg settlement dates (subject to the applicable settlement
              calendar). Other NSE SLBS variants — such as the full 12-month
              series (01–12) and shorter-tenure R3 (T+3) series for F&amp;O
              stocks — are outside the simulated v1 scope.
            </p>
          </div>
        </section>

        {/* 8. FAQ (--ground): 6 multi-open accordions */}
        <section id="faq" className="bg-ground band-pad border-t-2 border-text">
          <div className="container-page">
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <h2 className="text-h1">Frequently asked questions</h2>
              <IllustrativeTag variant="badge" />
            </div>
            <div className="space-y-3 max-w-4xl">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqs.includes(idx);
                return (
                  <div key={item.q} className="bg-surface brutal-card">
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

        {/* 9. Closing (--ground-inverse) */}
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
              {eligibleHoldings.length > 0 ? (
                <Link
                  to={`/slbm/lend/${eligibleHoldings[0].symbol}`}
                  className="btn-inverse"
                >
                  Start lending
                </Link>
              ) : (
                <Link to="/holdings" className="btn-inverse">
                  Check Holdings
                </Link>
              )}
              <Link to="/holdings" className="btn-inverse-outline">
                View holdings
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <AppFooter />
    </div>
  );
}
