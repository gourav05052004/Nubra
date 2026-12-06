import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Holding, TENURE_OPTIONS } from "@/mocks/holdings";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";
import { AnimatedINRRange } from "./AnimatedINR";

interface EarningsEstimatorProps {
  holdings: Holding[];
  initialSymbol?: string;
}

export function EarningsEstimator({
  holdings,
  initialSymbol,
}: EarningsEstimatorProps) {
  const eligibleHoldings = useMemo(
    () => holdings.filter((h) => h.eligible && h.availableQty > 0),
    [holdings]
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string>(
    initialSymbol && eligibleHoldings.some((h) => h.symbol === initialSymbol)
      ? initialSymbol
      : "ALL"
  );
  const [tenureMonths, setTenureMonths] = useState<1 | 2 | 3>(3);

  const series =
    TENURE_OPTIONS.find((t) => t.months === tenureMonths) ?? TENURE_OPTIONS[2];

  const {
    lowTotal,
    highTotal,
    shareCount,
    timestamp,
    targetSymbol,
    feePerShareLabel,
  } = useMemo(() => {
      if (selectedSymbol === "ALL") {
        let low = 0;
        let high = 0;
        let shares = 0;
        let ts = "";
        for (const h of eligibleHoldings) {
          const est = estimateEarnings(
            h.availableQty,
            h.feePerShareBand,
            series.feeScale
          );
          low += est.low;
          high += est.high;
          shares += h.availableQty;
          ts = est.timestamp;
        }
        return {
          lowTotal: low,
          highTotal: high,
          shareCount: shares,
          timestamp: ts || "As of today",
          targetSymbol: eligibleHoldings[0]?.symbol ?? "RELIANCE",
          feePerShareLabel: "Varies by stock (₹/share)",
        };
      }

      const chosen =
        eligibleHoldings.find((h) => h.symbol === selectedSymbol) ??
        eligibleHoldings[0];
      if (!chosen) {
        return {
          lowTotal: 0,
          highTotal: 0,
          shareCount: 0,
          timestamp: "As of today",
          targetSymbol: "RELIANCE",
          feePerShareLabel: "—",
        };
      }
      const est = estimateEarnings(
        chosen.availableQty,
        chosen.feePerShareBand,
        series.feeScale
      );
      const lowPs = Math.max(
        1,
        Math.round(chosen.feePerShareBand[0] * series.feeScale)
      );
      const highPs = Math.max(
        lowPs + 1,
        Math.round(chosen.feePerShareBand[1] * series.feeScale)
      );
      return {
        lowTotal: est.low,
        highTotal: est.high,
        shareCount: chosen.availableQty,
        timestamp: est.timestamp,
        targetSymbol: chosen.symbol,
        feePerShareLabel: `${formatINR(lowPs)}–${formatINR(highPs)}/share`,
      };
    }, [eligibleHoldings, selectedSymbol, series.feeScale]);

  const handleSelectStock = (val: string) => {
    setSelectedSymbol(val);
    track("slbm_estimator_used", { symbol: val, seriesCode: series.code });
  };

  const handleSelectTenure = (months: 1 | 2 | 3) => {
    setTenureMonths(months);
    const nextSeries =
      TENURE_OPTIONS.find((t) => t.months === months) ?? TENURE_OPTIONS[2];
    track("slbm_estimator_used", {
      symbol: selectedSymbol,
      seriesCode: nextSeries.code,
    });
  };

  return (
    <div className="bg-surface brutal-card-lg p-6">
      <div className="mb-4">
        <div className="inline-block bg-ground-alt border-2 border-text px-2 py-0.5 text-[13px] font-mono font-medium uppercase tracking-wider text-text mb-2">
          Personalised Estimator
        </div>
        <h3 className="text-h2">See what your shares could earn</h3>
      </div>

      {/* Stock selector */}
      <div className="mb-5">
        <label
          htmlFor="estimator-stock"
          className="block text-small font-medium text-text mb-2"
        >
          Which shares to estimate
        </label>
        <select
          id="estimator-stock"
          value={selectedSymbol}
          onChange={(e) => handleSelectStock(e.target.value)}
          className="w-full min-h-[44px] px-3 bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] font-mono text-base text-text"
        >
          <option value="ALL">
            All eligible shares ({eligibleHoldings.length} stocks)
          </option>
          {eligibleHoldings.map((h) => (
            <option key={h.symbol} value={h.symbol}>
              {h.symbol} — {h.availableQty} available ({formatINR(h.price)})
            </option>
          ))}
        </select>
      </div>

      {/* Fixed monthly contract series segmented control */}
      <div className="mb-6">
        <div className="text-small font-medium text-text mb-2">
          SLBS contract series
        </div>
        <div
          className="grid grid-cols-3 divide-x-2 divide-text border-2 border-text bg-ground shadow-[3px_3px_0_0_#04080F]"
          role="group"
          aria-label="Select lending contract series"
        >
          {TENURE_OPTIONS.map((opt) => {
            const selected = opt.months === tenureMonths;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => handleSelectTenure(opt.months)}
                aria-pressed={selected}
                className={`min-h-[68px] h-full px-2 sm:px-3 py-2.5 text-left flex flex-col justify-between transition-colors ${
                  selected
                    ? "bg-ground-alt font-medium"
                    : "hover:bg-surface/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="font-mono text-small font-medium text-text">
                    {opt.label}
                  </span>
                  {selected && (
                    <Check className="w-4 h-4 shrink-0 text-text" aria-hidden="true" />
                  )}
                </div>
                {opt.recommended ? (
                  <span className="inline-block w-fit max-w-full font-display text-[12px] sm:text-[13px] font-medium px-1 sm:px-1.5 py-0.5 border-2 border-text bg-accent text-text mt-1">
                    Recommended
                  </span>
                ) : (
                  <span className="text-[13px] font-mono text-text-3 mt-1">
                    Exp {opt.reverseLegDate}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Result box — clear gross vs charges vs net breakdown */}
      <div className="bg-ground p-5 mb-5 ledger-card-strong space-y-3">
        <div>
          <div className="text-small text-text-2 mb-1">
            Illustrative gross lending earnings
          </div>
          <div className="text-figure text-text">
            <AnimatedINRRange low={lowTotal} high={highTotal} />
          </div>
        </div>

        <div className="border-t border-hairline pt-3 space-y-1.5 text-small">
          <div className="flex justify-between gap-2">
            <span className="text-text-3">Selected stock</span>
            <span className="font-mono font-medium text-text">
              {selectedSymbol === "ALL"
                ? `All eligible (${eligibleHoldings.length} stocks)`
                : selectedSymbol}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-3">Available quantity</span>
            <span className="font-mono font-medium text-text">
              {shareCount} shares
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-3">Contract series</span>
            <span className="font-mono font-medium text-text">
              {series.code} (Rev. {series.reverseLegDate})
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-3">Lending fee (per share)</span>
            <span className="font-mono font-medium text-text">
              {feePerShareLabel}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-3">Est. charges</span>
            <span className="font-mono text-text-2">
              Not calculated in this prototype
            </span>
          </div>
        </div>

        <div className="border-t border-hairline pt-2.5 text-[13px] text-text-2 leading-snug">
          <strong>Net payout note:</strong> Final payout equals gross fee minus
          applicable brokerage, exchange, DP &amp; GST charges (subject to
          confirmation). Illustrative estimate, not guaranteed.
        </div>
        <div className="text-[12px] font-mono text-text-3 text-right">
          {timestamp}
        </div>
      </div>

      <Link
        to={`/slbm/lend/${targetSymbol}?series=${series.code}`}
        onClick={() =>
          track("slbm_lend_tapped", {
            symbol: targetSymbol,
            source: "estimator",
            seriesCode: series.code,
          })
        }
        className="btn-primary w-full"
      >
        Lend {targetSymbol} now
      </Link>
    </div>
  );
}
