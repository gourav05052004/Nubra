import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCheck2,
  Layers,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { AnimatedINR, AnimatedINRRange } from "@/components/AnimatedINR";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { track } from "@/lib/track";

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Holdings discovery",
    desc: "See idle days, eligible vs. ineligible shares, and rupee potential.",
    to: "/holdings",
    cta: "Open Holdings",
  },
  {
    step: "02",
    title: "Stock detail prompt",
    desc: "Contextual SLBM banner right on a stock you already hold.",
    to: "/stock/reliance",
    cta: "View RELIANCE",
  },
  {
    step: "03",
    title: "Trust & trade-offs",
    desc: "Answers safety, earnings, lock-in, and recall before any form.",
    to: "/slbm",
    cta: "Explore SLBM",
  },
  {
    step: "04",
    title: "3-decision ticket",
    desc: "Quantity, tenure, and fee with smart defaults under 60 seconds.",
    to: "/slbm/lend/RELIANCE",
    cta: "Open Ticket",
  },
  {
    step: "05",
    title: "Status & recovery",
    desc: "Live timeline, lower-fee recovery, and My Lending recall (T+2).",
    to: "/slbm/my-lending",
    cta: "My Lending",
  },
];

const CORE_QUESTIONS = [
  {
    num: "01",
    q: "Is it safe?",
    a: "Exchange clearing corporation manages settlement & borrower collateral under clearing rules.",
    Icon: ShieldCheck,
    to: "/slbm#safety",
  },
  {
    num: "02",
    q: "What do I earn?",
    a: "Rupee ranges calculated on your exact unpledged shares, never abstract %.",
    Icon: TrendingUp,
    to: "/slbm#eligible-shares",
  },
  {
    num: "03",
    q: "What do I give up?",
    a: "No selling, pledging, or AGM voting while lent — shown at equal weight.",
    Icon: Lock,
    to: "/slbm#tradeoffs",
  },
  {
    num: "04",
    q: "Can I get out?",
    a: "Submit an early recall anytime from My Lending for T+2 settlement return.",
    Icon: CheckCircle2,
    to: "/slbm#recall",
  },
];

export function HomePage() {
  const { holdings, orders, setDemoOpen } = useSlbmStore();

  useEffect(() => {
    track("slbm_entry_viewed", { surface: "home_landing" });
  }, []);

  const summary = useMemo(() => {
    let portfolioValue = 0;
    let lendableValue = 0;
    let estLow = 0;
    let estHigh = 0;
    let freeShares = 0;
    let eligibleCount = 0;

    for (const h of holdings) {
      portfolioValue += h.totalQty * h.price;
      if (h.eligible) {
        if (h.availableQty > 0) {
          eligibleCount += 1;
          freeShares += h.availableQty;
          lendableValue += h.availableQty * h.price;
          const est = estimateEarnings(h.availableQty, h.feePerShareBand, 1);
          estLow += est.low;
          estHigh += est.high;
        }
      }
    }

    return {
      portfolioValue,
      lendableValue,
      estLow,
      estHigh,
      freeShares,
      eligibleCount,
    };
  }, [holdings]);

  const activeOrPendingCount = orders.filter((o) =>
    ["Submitted", "Checking", "Pending", "Matched", "Active", "PartiallyMatched", "Recalled"].includes(
      o.status
    )
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1">
        {/* 1. Neubrutalist Hero (--ground-alt + architectural grid) */}
        <section className="bg-ground-alt ledger-grid-bg band-pad border-b-2 border-text">
          <div className="container-page">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Main headline, value prop, live portfolio pill, CTAs */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex flex-wrap items-center gap-2">
                  <span className="bg-accent text-text border-2 border-text shadow-[3px_3px_0_0_#04080F] px-3 py-1 font-mono text-small font-semibold uppercase tracking-wider">
                    Nubra SLBM · Securities Lending
                  </span>
                  <IllustrativeTag variant="badge" />
                </div>

                <h1 className="text-display text-text">
                  Put idle
                  <br />
                  shares to
                  <br />
                  work.
                </h1>

                <p className="text-base sm:text-lg text-text-2 max-w-xl font-display leading-relaxed">
                  Long-term shares don&apos;t have to sit idle in demat. Earn a
                  lending fee on shares you already hold — with safety and
                  trade-offs explained upfront before you ever place an order.
                </p>

                {/* Live portfolio earnings snapshot */}
                <div className="bg-ground brutal-card-lg p-6 max-w-xl space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-small font-mono text-text-3">
                    <span>
                      Your sample demat · {summary.freeShares} available shares
                    </span>
                    <span className="px-2 py-0.5 bg-surface border border-hairline font-semibold text-text">
                      {summary.eligibleCount} stocks ready
                    </span>
                  </div>
                  <div className="font-display font-bold text-2xl sm:text-3xl text-text">
                    Est. gross fee:{" "}
                    <span className="font-mono text-text">
                      <AnimatedINRRange
                        low={summary.estLow}
                        high={summary.estHigh}
                      />
                    </span>
                  </div>
                  <div className="text-small text-text-2">
                    Illustrative gross estimate before charges (not guaranteed) · Out of{" "}
                    <span className="font-mono font-medium text-text">
                      <AnimatedINR value={summary.portfolioValue} />
                    </span>{" "}
                    portfolio value
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/holdings"
                    onClick={() =>
                      track("slbm_entry_clicked", { surface: "home_primary" })
                    }
                    className="btn-primary"
                  >
                    <span>Start from Holdings</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/slbm"
                    onClick={() =>
                      track("slbm_entry_clicked", { surface: "home_slbm" })
                    }
                    className="btn-secondary"
                  >
                    Explore SLBM Guide
                  </Link>
                </div>
              </div>

              {/* Right: Interactive 5-Step Journey Map */}
              <div className="lg:col-span-5 bg-ground brutal-card-lg p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b-2 border-text pb-3">
                  <div>
                    <div className="text-small font-mono uppercase tracking-wider text-text-3">
                      End-to-End Prototype
                    </div>
                    <h2 className="text-h2">Guided lending journey</h2>
                  </div>
                  <Compass className="w-5 h-5 text-text shrink-0" aria-hidden="true" />
                </div>

                <ol className="space-y-2.5" aria-label="SLBM prototype journey steps">
                  {JOURNEY_STEPS.map((item) => {
                    const isStart = item.step === "01";
                    return (
                      <li key={item.step}>
                        <Link
                          to={item.to}
                          className={`p-3.5 flex items-center justify-between gap-3 no-underline transition-colors ${
                            isStart
                              ? "bg-ground-alt brutal-card-sm hover:bg-surface"
                              : "bg-ground ledger-card hover:bg-surface"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`px-2 py-0.5 border font-mono text-small font-bold shrink-0 ${
                                isStart
                                  ? "bg-accent border-text text-text"
                                  : "bg-surface border-hairline text-text-2"
                              }`}
                            >
                              {item.step}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-base text-text flex items-center gap-2">
                                <span>{item.title}</span>
                                {isStart && (
                                  <span className="text-[11px] font-mono uppercase tracking-wider px-1.5 py-0.5 bg-ground border border-text text-text">
                                    Start here
                                  </span>
                                )}
                              </div>
                              <div className="text-small text-text-2 leading-snug mt-0.5">
                                {item.desc}
                              </div>
                            </div>
                          </div>
                          <span className="text-small font-mono font-semibold text-text shrink-0 inline-flex items-center gap-1">
                            <span className="hidden sm:inline">{item.cta}</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>

                <div className="pt-2 border-t-2 border-text flex flex-wrap items-center justify-between gap-2">
                  <span className="text-small font-mono text-text-3">
                    Active/pending orders: {activeOrPendingCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDemoOpen(true)}
                    className="btn-secondary py-2 px-3 min-h-[44px] text-small"
                  >
                    <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                    <span>Test F1–F7 edge states</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Core Thesis Band (--ground-inverse): Four questions before any form */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page space-y-6">
            <div className="max-w-2xl">
              <div className="text-small font-mono uppercase tracking-wider text-text-inverse/80 mb-2">
                Trust &amp; comprehension first
              </div>
              <h2 className="text-h1 text-text-inverse">
                Four questions answered before you lend
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CORE_QUESTIONS.map(({ num, q, a, Icon, to }) => (
                <Link
                  key={num}
                  to={to}
                  className="brutal-card-inverse bg-ground-inverse p-5 no-underline hover:bg-accent hover:text-ground-inverse transition-colors flex flex-col justify-between gap-4 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-accent text-ground-inverse border border-ground-alt font-mono text-small font-bold">
                      {num}
                    </span>
                    <Icon
                      className="w-5 h-5 text-ground-alt group-hover:text-ground-inverse"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h3 className="text-h2 text-text-inverse group-hover:text-ground-inverse mb-1">
                      {q}
                    </h3>
                    <p className="text-small text-text-inverse/85 group-hover:text-ground-inverse">
                      {a}
                    </p>
                  </div>
                  <div className="text-small font-mono font-semibold text-ground-alt group-hover:text-ground-inverse inline-flex items-center gap-1">
                    <span>Read section</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Holdings Preview Band (--ground) */}
        <section className="bg-ground band-pad border-b-2 border-text">
          <div className="container-page space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-small font-mono uppercase tracking-wider text-text-3 mb-1">
                  Show their money, not jargon
                </div>
                <h2 className="text-h1">Your holdings at a glance</h2>
              </div>
              <Link to="/holdings" className="btn-secondary shrink-0">
                <span>View all {holdings.length} holdings</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {holdings.slice(0, 3).map((h) => {
                const est = h.eligible
                  ? estimateEarnings(h.availableQty, h.feePerShareBand, 1)
                  : null;
                return (
                  <div
                    key={h.symbol}
                    className="bg-surface brutal-card-sm p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Link
                          to={`/stock/${h.symbol.toLowerCase()}`}
                          className="text-h2 font-mono text-text hover:underline"
                        >
                          {h.symbol}
                        </Link>
                        <span
                          className={`text-[13px] font-mono px-2 py-0.5 border font-medium ${
                            h.eligible
                              ? "bg-ground-alt border-text text-text"
                              : "bg-ground border-hairline text-text-3"
                          }`}
                        >
                          {h.demandLabel}
                        </span>
                      </div>
                      <div className="text-small text-text-2 mb-3">{h.name}</div>
                      <div className="bg-ground ledger-card p-3 text-small space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <span className="text-text-3">Avail / Total</span>
                          <span className="font-mono font-medium text-text">
                            {h.availableQty} / {h.totalQty} shares
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-text-3">Idle in demat</span>
                          <span className="font-mono font-medium text-text">
                            {h.idleDays} days
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-text-3">Est. gross fee</span>
                          <span className="font-mono font-semibold text-text">
                            {est ? est.formattedRange : "Not eligible"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {h.eligible && h.availableQty > 0 ? (
                      <Link
                        to={`/slbm/lend/${h.symbol}`}
                        className="btn-primary w-full text-small"
                      >
                        Lend {h.symbol}
                      </Link>
                    ) : h.eligible ? (
                      <Link
                        to="/slbm/my-lending"
                        className="btn-secondary w-full text-small"
                      >
                        Manage active lends
                      </Link>
                    ) : (
                      <Link
                        to={`/stock/${h.symbol.toLowerCase()}`}
                        className="btn-secondary w-full text-small"
                      >
                        Why not eligible
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Prototype Capabilities & Demo Scenarios (--ground-alt) */}
        <section className="bg-ground-alt band-pad border-b-2 border-text">
          <div className="container-page">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-ground ledger-card-strong p-6 space-y-2.5">
                <div className="w-9 h-9 bg-surface border border-text flex items-center justify-center mb-3">
                  <Layers className="w-5 h-5 text-text" aria-hidden="true" />
                </div>
                <h3 className="text-h2">Three decisions max</h3>
                <p className="text-small text-text-2 leading-relaxed">
                  Quantity (with lot rounding), fixed monthly contract series, and
                  market-based or custom fee — each pre-filled with a smart
                  default.
                </p>
              </div>

              <div className="bg-ground ledger-card-strong p-6 space-y-2.5">
                <div className="w-9 h-9 bg-surface border border-text flex items-center justify-center mb-3">
                  <FileCheck2 className="w-5 h-5 text-text" aria-hidden="true" />
                </div>
                <h3 className="text-h2">Plain consent &amp; recovery</h3>
                <p className="text-small text-text-2 leading-relaxed">
                  Receipt ledger with required acknowledgement, idempotent order
                  placement, and recovery flows for pledged, unmatched, and
                  partial matches.
                </p>
              </div>

              <div className="bg-ground ledger-card-strong p-6 space-y-3">
                <div className="w-9 h-9 bg-surface border border-text flex items-center justify-center mb-1">
                  <SlidersHorizontal className="w-5 h-5 text-text" aria-hidden="true" />
                </div>
                <h3 className="text-h2">Live telemetry &amp; F1–F7</h3>
                <p className="text-small text-text-2 leading-relaxed">
                  Use Demo controls to test rejected (F1), unmatched (F2),
                  partial match (F3), timeout (F7), and live funnel events.
                </p>
                <button
                  type="button"
                  onClick={() => setDemoOpen(true)}
                  className="btn-secondary w-full text-small"
                >
                  Open Demo controls
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Closing CTA (--ground-inverse) */}
        <section className="bg-ground-inverse text-text-inverse band-pad">
          <div className="container-page flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="text-h1 text-text-inverse">
                Ready to start your first lend?
              </h2>
              <p className="text-base text-text-inverse/80 mt-2">
                Walk through the happy path from Holdings or jump straight into
                the SLBM guide.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/holdings" className="btn-inverse">
                Start from Holdings
              </Link>
              <Link to="/slbm/lend/RELIANCE" className="btn-inverse-outline">
                Open Order Ticket
              </Link>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
