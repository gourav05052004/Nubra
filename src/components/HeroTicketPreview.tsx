import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Holding, TENURE_OPTIONS } from "@/mocks/holdings";
import { estimateEarnings, getSeriesMarketFee } from "@/lib/estimate";
import { HeroAccrualStepChart } from "./Charts";
import { IllustrativeTag } from "./IllustrativeTag";

interface HeroTicketPreviewProps {
  holdings: Holding[];
}

interface PreviewState {
  label: string;
  symbol: string;
  qty: number;
  seriesIdx: 0 | 1 | 2;
}

const PREVIEW_STATES: PreviewState[] = [
  {
    label: "01 · Qty set",
    symbol: "RELIANCE",
    qty: 88,
    seriesIdx: 2,
  },
  {
    label: "02 · Series",
    symbol: "RELIANCE",
    qty: 88,
    seriesIdx: 1,
  },
  {
    label: "03 · Estimate",
    symbol: "INFY",
    qty: 120,
    seriesIdx: 2,
  },
];

export function HeroTicketPreview({ holdings }: HeroTicketPreviewProps) {
  const reduceMotion = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduceMotion || paused) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % PREVIEW_STATES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [reduceMotion, paused]);

  const activeState = PREVIEW_STATES[reduceMotion ? 0 : idx];
  const holding =
    holdings.find((h) => h.symbol === activeState.symbol) ?? holdings[0];
  const series = TENURE_OPTIONS[activeState.seriesIdx] ?? TENURE_OPTIONS[2];

  const effectiveQty = holding
    ? Math.min(activeState.qty, holding.availableQty || activeState.qty)
    : 0;

  const est = useMemo(() => {
    if (!holding) return estimateEarnings(0, [0, 0], 1);
    return estimateEarnings(
      effectiveQty,
      holding.feePerShareBand,
      series.feeScale
    );
  }, [holding, effectiveQty, series.feeScale]);

  if (!holding) return null;

  const marketFee = getSeriesMarketFee(
    holding.marketFeePerShare,
    series.feeScale
  );

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        className="brutal-card-lg bg-ground"
        aria-label="Live preview of the SLBM lending order ticket"
      >
        {/* Browser frame bar with 3 square dots */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b-2 border-text bg-surface">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-3 h-3 bg-accent border border-text inline-block" />
            <span className="w-3 h-3 bg-ground-alt border border-text inline-block" />
            <span className="w-3 h-3 bg-ground border border-text inline-block" />
          </div>
          <span className="text-small text-text-3 font-mono truncate px-2">
            nubra.in/slbm/lend/{holding.symbol}
          </span>
          <IllustrativeTag />
        </div>

        {/* State switcher strip */}
        <div
          className="grid grid-cols-3 divide-x-2 divide-text border-b-2 border-text bg-surface"
          role="tablist"
          aria-label="Ticket preview states"
        >
          {PREVIEW_STATES.map((st, i) => {
            const active = (reduceMotion ? 0 : idx) === i;
            return (
              <button
                key={st.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIdx(i)}
                className={`min-h-[38px] px-2 py-1.5 text-[13px] font-mono text-left truncate ${
                  active
                    ? "bg-ground-alt font-semibold text-text"
                    : "text-text-2 hover:bg-ground"
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        {/* Ticket preview body */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-small text-text-3">Order ticket</div>
              <div className="font-display font-bold text-lg">
                Lend {holding.symbol}
              </div>
            </div>
            <span className="text-small px-2.5 py-1 bg-surface border-2 border-text font-mono font-medium">
              {effectiveQty} available
            </span>
          </div>

          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>1. Quantity</span>
            <span className="font-mono font-medium">
              {effectiveQty} shares
            </span>
          </div>
          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>2. Series</span>
            <span className="font-mono font-medium">
              {series.label} ({series.reverseLegDate})
            </span>
          </div>
          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>3. Fee</span>
            <span className="font-mono font-medium">
              Market (~₹{marketFee.toFixed(1)}/share)
            </span>
          </div>

          <div className="bg-ground-alt p-3.5 text-small border-2 border-text shadow-[3px_3px_0_0_#04080F]">
            <div className="flex justify-between items-baseline gap-2">
              <span className="text-text-2">Est. gross fee</span>
              <span className="font-mono font-medium text-base text-text">
                {est.formattedRange}
              </span>
            </div>
            <div className="text-text-2 mt-1">
              You can&apos;t sell these shares meanwhile. Gross estimate before
              applicable charges; not guaranteed.
            </div>
          </div>
        </div>
      </div>

      {/* Compact earnings accrual step chart filling right column */}
      <HeroAccrualStepChart
        symbol={holding.symbol}
        tenureMonths={series.months}
        lowTotal={est.low}
        highTotal={est.high}
      />
    </div>
  );
}
