import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Holding, TENURE_OPTIONS } from "@/mocks/holdings";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";
import { MonthlyAccrualBarChart } from "./Charts";

interface InverseCalculatorBandProps {
  holdings: Holding[];
}

export function InverseCalculatorBand({ holdings }: InverseCalculatorBandProps) {
  const eligible = useMemo(
    () => holdings.filter((h) => h.eligible && h.totalQty - h.pledgedQty > 0),
    [holdings]
  );

  const [symbol, setSymbol] = useState(eligible[0]?.symbol ?? "RELIANCE");
  const selectedHolding =
    eligible.find((h) => h.symbol === symbol) ?? eligible[0];

  const freeQty = selectedHolding
    ? Math.max(0, selectedHolding.totalQty - selectedHolding.pledgedQty)
    : 0;
  const lotSize = selectedHolding?.lotSize ?? 1;
  const maxLots = Math.max(1, Math.floor(freeQty / lotSize));

  const [lots, setLots] = useState<number>(maxLots);
  const [tenureMonths, setTenureMonths] = useState<1 | 2 | 3>(3);

  // Clamp lots when stock changes
  const effectiveLots = Math.min(lots, maxLots);
  const qty = effectiveLots * lotSize;

  const tenure =
    TENURE_OPTIONS.find((t) => t.months === tenureMonths) ?? TENURE_OPTIONS[2];

  const est = useMemo(() => {
    if (!selectedHolding) {
      return estimateEarnings(0, 0, [0, 0], tenure.days);
    }
    return estimateEarnings(
      qty,
      selectedHolding.price,
      selectedHolding.feeBandPct,
      tenure.days
    );
  }, [selectedHolding, qty, tenure.days]);

  if (!selectedHolding) return null;

  const handleStockChange = (nextSym: string) => {
    const nextH = eligible.find((h) => h.symbol === nextSym);
    setSymbol(nextSym);
    if (nextH) {
      const nextMax = Math.max(
        1,
        Math.floor((nextH.totalQty - nextH.pledgedQty) / nextH.lotSize)
      );
      setLots(nextMax);
    }
    track("slbm_estimator_used", {
      source: "inverse_calculator",
      symbol: nextSym,
      tenureMonths,
    });
  };

  const handleLotsChange = (nextLots: number) => {
    setLots(nextLots);
    track("slbm_estimator_used", {
      source: "inverse_calculator",
      symbol: selectedHolding.symbol,
      qty: nextLots * lotSize,
      tenureMonths,
    });
  };

  const handleTenureChange = (m: 1 | 2 | 3) => {
    setTenureMonths(m);
    track("slbm_estimator_used", {
      source: "inverse_calculator",
      symbol: selectedHolding.symbol,
      qty,
      tenureMonths: m,
    });
  };

  return (
    <section className="bg-ground-inverse text-text-inverse band-pad">
      <div className="container-page">
        <div className="max-w-2xl mb-8">
          <div className="text-small uppercase tracking-wider text-text-inverse/75 mb-2">
            Interactive Calculator
          </div>
          <h2 className="text-h1 text-text-inverse">
            Compare idle shares against lending
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 brutal-card-inverse p-6 space-y-6 bg-ground-inverse">
            <div>
              <label
                htmlFor="calc-stock-select"
                className="block text-small font-mono text-text-inverse mb-2"
              >
                Eligible stock
              </label>
              <select
                id="calc-stock-select"
                value={selectedHolding.symbol}
                onChange={(e) => handleStockChange(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-ground-inverse text-text-inverse border-2 border-ground-alt font-mono text-base"
              >
                {eligible.map((h) => (
                  <option key={h.symbol} value={h.symbol}>
                    {h.symbol} — {Math.max(0, h.totalQty - h.pledgedQty)} free shares
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-small font-mono mb-2">
                <label htmlFor="calc-qty-slider" className="text-text-inverse">
                  Quantity ({lotSize > 1 ? `${lotSize}/lot` : "shares"})
                </label>
                <span className="font-medium text-text-inverse">
                  {qty} / {freeQty} shares
                </span>
              </div>
              <input
                id="calc-qty-slider"
                type="range"
                min={1}
                max={maxLots}
                step={1}
                value={effectiveLots}
                onChange={(e) => handleLotsChange(parseInt(e.target.value, 10))}
                className="square-slider"
              />
              <div className="flex justify-between text-[13px] font-mono text-text-inverse/70 mt-1">
                <span>{lotSize} shares</span>
                <span>{freeQty} max free</span>
              </div>
            </div>

            <div>
              <div className="text-small font-mono text-text-inverse mb-2">
                Tenure
              </div>
              <div
                className="grid grid-cols-3 divide-x-2 divide-ground-alt border-2 border-ground-alt"
                role="group"
                aria-label="Calculator tenure"
              >
                {TENURE_OPTIONS.map((opt) => {
                  const selected = opt.months === tenureMonths;
                  return (
                    <button
                      key={opt.months}
                      type="button"
                      onClick={() => handleTenureChange(opt.months)}
                      aria-pressed={selected}
                      className={`min-h-[48px] px-3 py-2 font-mono text-small flex items-center justify-between gap-1 ${
                        selected
                          ? "bg-ground-alt text-ground-inverse font-semibold"
                          : "text-text-inverse hover:bg-accent hover:text-ground-inverse"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <Link
              to={`/slbm/lend/${selectedHolding.symbol}?qty=${qty}`}
              className="btn-inverse w-full"
            >
              Lend {qty} {selectedHolding.symbol}
            </Link>
          </div>

          {/* Comparison + Bar Chart */}
          <div className="lg:col-span-7 brutal-card-lg-inverse p-6 space-y-6 bg-ground-inverse">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border-2 border-text-inverse/40 p-5">
                <div className="text-small font-mono text-text-inverse/80 mb-1">
                  Idle shares
                </div>
                <div className="text-figure font-mono text-text-inverse">
                  ₹0
                </div>
                <div className="text-small font-mono text-text-inverse/80 mt-1">
                  Sitting in demat with no lending fee
                </div>
              </div>

              <div className="border-2 border-ground-alt bg-accent/20 p-5 shadow-[3px_3px_0_0_#507DBC]">
                <div className="text-small font-mono text-text-inverse/75 mb-1">
                  Lending ({tenure.label})
                </div>
                <div className="text-figure font-mono text-text-inverse">
                  est. {formatINR(est.low)} to {formatINR(est.high)}
                </div>
                <div className="text-small font-mono text-text-inverse/70 mt-1">
                  {selectedHolding.feeBandPct[0]}%–{selectedHolding.feeBandPct[1]}%
                  p.a. illustrative band
                </div>
              </div>
            </div>

            <div>
              <div className="text-small font-mono text-text-inverse/80 mb-3">
                Monthly cumulative accrual projection (solid = low band, hatched = high band)
              </div>
              <MonthlyAccrualBarChart
                months={tenureMonths}
                lowTotal={est.low}
                highTotal={est.high}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-text-inverse/20 text-small font-mono text-text-inverse/75">
              <span>Estimate, not guaranteed</span>
              <span>{est.timestamp}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
