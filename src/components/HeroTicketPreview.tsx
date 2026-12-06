import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Holding } from "@/mocks/holdings";
import { estimateEarnings } from "@/lib/estimate";
import { HeroAccrualStepChart } from "./Charts";
import { IllustrativeTag } from "./IllustrativeTag";

interface HeroTicketPreviewProps {
  holdings: Holding[];
}

interface PreviewState {
  label: string;
  symbol: string;
  qty: number;
  tenureMonths: 1 | 2 | 3;
  tenureDays: number;
  tenureLabel: string;
}

const PREVIEW_STATES: PreviewState[] = [
  {
    label: "01 · Qty set",
    symbol: "RELIANCE",
    qty: 88,
    tenureMonths: 3,
    tenureDays: 90,
    tenureLabel: "3 months (Recommended)",
  },
  {
    label: "02 · Tenure",
    symbol: "RELIANCE",
    qty: 88,
    tenureMonths: 2,
    tenureDays: 60,
    tenureLabel: "2 months",
  },
  {
    label: "03 · Estimate",
    symbol: "INFY",
    qty: 120,
    tenureMonths: 3,
    tenureDays: 90,
    tenureLabel: "3 months (Recommended)",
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

  const est = useMemo(() => {
    if (!holding) return estimateEarnings(0, 0, [0, 0], 90);
    const qty = Math.min(
      activeState.qty,
      Math.max(0, holding.totalQty - holding.pledgedQty) || activeState.qty
    );
    return estimateEarnings(
      qty,
      holding.price,
      holding.feeBandPct,
      activeState.tenureDays
    );
  }, [holding, activeState.qty, activeState.tenureDays]);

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
            nubra.in/slbm/lend/{activeState.symbol}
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
                Lend {activeState.symbol}
              </div>
            </div>
            <span className="text-small px-2.5 py-1 bg-surface border-2 border-text font-mono font-medium">
              {activeState.qty} free
            </span>
          </div>

          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>1. Quantity</span>
            <span className="font-mono font-medium">
              {activeState.qty} shares
            </span>
          </div>
          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>2. Tenure</span>
            <span className="font-mono font-medium">
              {activeState.tenureLabel}
            </span>
          </div>
          <div className="bg-surface border-2 border-text p-3 flex items-center justify-between text-small">
            <span>3. Fee</span>
            <span className="font-mono font-medium">
              Market-based (~{(holding?.marketFeePct ?? 1.8).toFixed(1)}% p.a.)
            </span>
          </div>

          <div className="bg-ground-alt p-3.5 text-small border-2 border-text shadow-[3px_3px_0_0_#04080F]">
            <div className="flex justify-between items-baseline gap-2">
              <span className="text-text-2">Est. earnings</span>
              <span className="font-mono font-medium text-base text-text">
                {est.formattedRange}
              </span>
            </div>
            <div className="text-text-2 mt-1">
              You can&apos;t sell these shares meanwhile. Estimate, not guaranteed.
            </div>
          </div>
        </div>
      </div>

      {/* Compact earnings accrual step chart filling right column */}
      <HeroAccrualStepChart
        symbol={activeState.symbol}
        tenureMonths={activeState.tenureMonths}
        lowTotal={est.low}
        highTotal={est.high}
      />
    </div>
  );
}
