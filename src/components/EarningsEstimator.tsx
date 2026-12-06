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
    () => holdings.filter((h) => h.eligible && h.totalQty - h.pledgedQty > 0),
    [holdings]
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string>(
    initialSymbol && eligibleHoldings.some((h) => h.symbol === initialSymbol)
      ? initialSymbol
      : "ALL"
  );
  const [tenureMonths, setTenureMonths] = useState<1 | 2 | 3>(3);

  const tenure =
    TENURE_OPTIONS.find((t) => t.months === tenureMonths) ?? TENURE_OPTIONS[2];

  const { lowTotal, highTotal, shareCount, timestamp, targetSymbol } =
    useMemo(() => {
      if (selectedSymbol === "ALL") {
        let low = 0;
        let high = 0;
        let shares = 0;
        let ts = "";
        for (const h of eligibleHoldings) {
          const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
          const est = estimateEarnings(
            freeQty,
            h.price,
            h.feeBandPct,
            tenure.days
          );
          low += est.low;
          high += est.high;
          shares += freeQty;
          ts = est.timestamp;
        }
        return {
          lowTotal: low,
          highTotal: high,
          shareCount: shares,
          timestamp: ts || "As of today",
          targetSymbol: eligibleHoldings[0]?.symbol ?? "RELIANCE",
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
        };
      }
      const freeQty = Math.max(0, chosen.totalQty - chosen.pledgedQty);
      const est = estimateEarnings(
        freeQty,
        chosen.price,
        chosen.feeBandPct,
        tenure.days
      );
      return {
        lowTotal: est.low,
        highTotal: est.high,
        shareCount: freeQty,
        timestamp: est.timestamp,
        targetSymbol: chosen.symbol,
      };
    }, [eligibleHoldings, selectedSymbol, tenure.days]);

  const handleSelectStock = (val: string) => {
    setSelectedSymbol(val);
    track("slbm_estimator_used", { symbol: val, tenureMonths });
  };

  const handleSelectTenure = (months: 1 | 2 | 3) => {
    setTenureMonths(months);
    track("slbm_estimator_used", { symbol: selectedSymbol, tenureMonths: months });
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
          {eligibleHoldings.map((h) => {
            const freeQty = Math.max(0, h.totalQty - h.pledgedQty);
            return (
              <option key={h.symbol} value={h.symbol}>
                {h.symbol} — {freeQty} free shares ({formatINR(h.price)})
              </option>
            );
          })}
        </select>
      </div>

      {/* Tenure segmented control */}
      <div className="mb-6">
        <div className="text-small font-medium text-text mb-2">
          Lending tenure
        </div>
        <div
          className="grid grid-cols-3 divide-x-2 divide-text border-2 border-text bg-ground shadow-[3px_3px_0_0_#04080F]"
          role="group"
          aria-label="Select lending tenure"
        >
          {TENURE_OPTIONS.map((opt) => {
            const selected = opt.months === tenureMonths;
            return (
              <button
                key={opt.months}
                type="button"
                onClick={() => handleSelectTenure(opt.months)}
                aria-pressed={selected}
                className={`min-h-[64px] h-full px-2 sm:px-3 py-2.5 text-left flex flex-col justify-between transition-colors ${
                  selected
                    ? "bg-ground-alt font-medium"
                    : "hover:bg-surface/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="font-mono text-sm font-medium text-text">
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
                    {opt.days} days
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Result box */}
      <div className="bg-ground p-5 mb-5 border-2 border-text shadow-[3px_3px_0_0_#04080F]">
        <div className="text-small text-text-3 mb-1">
          Estimated earnings ({shareCount} free shares · {tenure.label})
        </div>
        <div className="text-figure text-text mb-2">
          <AnimatedINRRange low={lowTotal} high={highTotal} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-small text-text-3">
          <span>Estimate, not guaranteed</span>
          <span>{timestamp}</span>
        </div>
      </div>

      <Link
        to={`/slbm/lend/${targetSymbol}`}
        onClick={() =>
          track("slbm_lend_tapped", {
            symbol: targetSymbol,
            source: "estimator",
          })
        }
        className="btn-primary w-full"
      >
        Lend {targetSymbol} now
      </Link>
    </div>
  );
}
