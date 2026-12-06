import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Info, ChevronDown, ChevronUp } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { MiniSparkline } from "@/components/Charts";
import { AnimatedINR, AnimatedINRRange } from "@/components/AnimatedINR";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";

type FilterMode = "all" | "eligible" | "ineligible";
type SortMode = "earnings" | "value" | "idle" | "name";

export function HoldingsPage() {
  const { holdings } = useSlbmStore();
  const navigate = useNavigate();
  const [expandedIneligible, setExpandedIneligible] = useState<string | null>(
    null
  );
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("earnings");

  useEffect(() => {
    track("slbm_entry_viewed", { surface: "holdings" });
  }, []);

  const summary = useMemo(() => {
    let portfolioValue = 0;
    let lendableValue = 0;
    let estLow = 0;
    let estHigh = 0;
    let idleSum = 0;

    for (const h of holdings) {
      portfolioValue += h.totalQty * h.price;
      idleSum += h.idleDays;
      if (h.eligible) {
        const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
        lendableValue += freeQty * h.price;
        const est = estimateEarnings(freeQty, h.price, h.feeBandPct, 90);
        estLow += est.low;
        estHigh += est.high;
      }
    }

    return {
      portfolioValue,
      lendableValue,
      estLow,
      estHigh,
      avgIdleDays: holdings.length ? Math.round(idleSum / holdings.length) : 0,
    };
  }, [holdings]);

  const maxIdleDays = Math.max(...holdings.map((h) => h.idleDays), 1);

  const visibleHoldings = useMemo(() => {
    const filtered = holdings.filter((h) => {
      if (filter === "eligible") return h.eligible;
      if (filter === "ineligible") return !h.eligible;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name") return a.symbol.localeCompare(b.symbol);
      if (sortBy === "idle") return b.idleDays - a.idleDays;
      if (sortBy === "value") return b.totalQty * b.price - a.totalQty * a.price;
      const aEst = a.eligible
        ? estimateEarnings(
            Math.max(0, a.totalQty - a.pledgedQty),
            a.price,
            a.feeBandPct,
            90
          ).mid
        : -1;
      const bEst = b.eligible
        ? estimateEarnings(
            Math.max(0, b.totalQty - b.pledgedQty),
            b.price,
            b.feeBandPct,
            90
          ).mid
        : -1;
      return bEst - aEst;
    });
  }, [holdings, filter, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1 container-page py-8 space-y-6">
        {/* Title */}
        <div>
          <div className="text-small uppercase tracking-wider text-text-3 mb-1">
            Demat Portfolio
          </div>
          <h1 className="text-h1">Your holdings</h1>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface p-5">
            <div className="text-small text-text-3 mb-1">Portfolio value</div>
            <div className="text-h2 font-mono">
              <AnimatedINR value={summary.portfolioValue} />
            </div>
          </div>
          <div className="bg-surface p-5">
            <div className="text-small text-text-3 mb-1">Lendable value</div>
            <div className="text-h2 font-mono">
              <AnimatedINR value={summary.lendableValue} />
            </div>
          </div>
          <div className="bg-surface p-5">
            <div className="text-small text-text-3 mb-1">
              Est. 3-month potential
            </div>
            <div className="text-h2 font-mono">
              <AnimatedINRRange low={summary.estLow} high={summary.estHigh} />
            </div>
          </div>
          <div className="bg-surface p-5">
            <div className="text-small text-text-3 mb-1">Idle-days average</div>
            <div className="text-h2 font-mono">{summary.avgIdleDays} days</div>
          </div>
        </div>

        {/* Inverse-ground banner */}
        <div className="bg-ground-inverse text-text-inverse p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-small font-mono text-text-inverse/75 mb-1">
              SLBM · Idle shares opportunity
            </div>
            <div className="font-display font-semibold text-xl sm:text-2xl text-text-inverse">
              <span className="font-mono">
                <AnimatedINRRange low={summary.estLow} high={summary.estHigh} />
              </span>{" "}
              waiting in idle shares over 3 months
            </div>
            <div className="text-small font-mono text-text-inverse/75 mt-1">
              Estimate, not guaranteed · Your shares stay yours
            </div>
          </div>
          <Link
            to="/slbm"
            onClick={() =>
              track("slbm_entry_clicked", { surface: "holdings_banner" })
            }
            className="btn-inverse shrink-0"
          >
            <span>Explore SLBM</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Filter chips & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter holdings"
          >
            {(
              [
                { key: "all", label: `All (${holdings.length})` },
                {
                  key: "eligible",
                  label: `Eligible (${holdings.filter((h) => h.eligible).length})`,
                },
                {
                  key: "ineligible",
                  label: `Not eligible (${holdings.filter((h) => !h.eligible).length})`,
                },
              ] as const
            ).map((chip) => {
              const active = filter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-4 py-2 font-mono text-small border ${
                    active
                      ? "bg-text text-text-inverse border-text font-medium"
                      : "bg-surface text-text border-hairline hover:border-text"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="holdings-sort"
              className="text-small font-mono text-text-3 shrink-0"
            >
              Sort by:
            </label>
            <select
              id="holdings-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="min-h-[44px] px-3 bg-surface border border-hairline font-mono text-small text-text"
            >
              <option value="earnings">Est. earnings</option>
              <option value="value">Holding value</option>
              <option value="idle">Idle days</option>
              <option value="name">Symbol (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Holdings rows */}
        <div className="space-y-4">
          {visibleHoldings.map((h) => {
            const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
            const est = h.eligible
              ? estimateEarnings(freeQty, h.price, h.feeBandPct, 90)
              : null;
            const showReason = expandedIneligible === h.symbol;
            const idlePct = Math.round((h.idleDays / maxIdleDays) * 100);

            return (
              <div key={h.symbol} className="bg-surface row-lift p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Stock identity, sparkline, quantities & idle bar */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        to={`/stock/${h.symbol.toLowerCase()}`}
                        className="text-h2 text-text hover:underline"
                      >
                        {h.symbol}
                      </Link>
                      <span className="text-small text-text-3">{h.name}</span>
                      <MiniSparkline series={h.priceSeries} symbol={h.symbol} />
                      {h.eligible && (
                        <span className="text-[13px] font-mono px-2 py-0.5 bg-ground border border-hairline text-text-2">
                          {h.demandLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-small text-text-2 font-mono">
                      <span>
                        Qty: <strong>{h.totalQty}</strong>
                        {h.pledgedQty > 0 && (
                          <span className="text-text-3">
                            {" "}
                            ({h.pledgedQty} pledged · {freeQty} free)
                          </span>
                        )}
                      </span>
                      <span>LTP: {formatINR(h.price)}</span>
                      {h.lotSize > 1 && (
                        <span className="inline-flex items-center gap-1.5">
                          <span>Lot size: {h.lotSize}</span>
                          <IllustrativeTag />
                        </span>
                      )}
                    </div>

                    {/* Idle for N days bar */}
                    <div className="flex items-center gap-3 max-w-sm">
                      <div className="flex-1 h-2 bg-ground border border-hairline">
                        <div
                          className="h-full bg-text-3"
                          style={{ width: `${idlePct}%` }}
                        />
                      </div>
                      <span className="text-[13px] font-mono text-text-3 shrink-0">
                        Idle for {h.idleDays} days
                      </span>
                    </div>
                  </div>

                  {/* Right: Eligibility chip or Not eligible */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                    {h.eligible && est ? (
                      <>
                        <div className="text-left sm:text-right">
                          <div className="text-small text-text-3">
                            Est. 3m lending fee
                          </div>
                          <div className="font-mono font-medium text-base">
                            {est.formattedRange}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            track("slbm_entry_clicked", {
                              surface: "holdings_chip",
                              symbol: h.symbol,
                            });
                            navigate(`/slbm?stock=${h.symbol}`);
                          }}
                          className="min-h-[44px] px-4 py-2 bg-ground border border-text font-mono text-small font-medium text-text inline-flex items-center justify-center gap-2 hover:bg-text hover:text-text-inverse transition-colors"
                        >
                          <span>Earn on idle shares</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIneligible((prev) =>
                            prev === h.symbol ? null : h.symbol
                          )
                        }
                        aria-expanded={showReason}
                        className="min-h-[44px] px-4 py-2 bg-ground border border-hairline font-mono text-small text-text-3 inline-flex items-center justify-center gap-2 hover:text-text"
                      >
                        <Info className="w-4 h-4" aria-hidden="true" />
                        <span>Not eligible</span>
                        {showReason ? (
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {!h.eligible && showReason && (
                  <div className="mt-4 pt-3 border-t border-hairline text-small text-text-2 space-y-1">
                    <div>
                      <strong>Why {h.symbol} is not eligible:</strong>{" "}
                      {h.ineligibleReason}
                    </div>
                    <div className="text-text-3">
                      You can hold and trade these shares normally; only
                      exchange-listed unpledged shares can be lent on SLBM.
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
