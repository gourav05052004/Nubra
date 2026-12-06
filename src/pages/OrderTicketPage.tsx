import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Lock, Minus, Plus, RefreshCw, X } from "lucide-react";
import { useSlbmStore } from "@/state/store";
import { TENURE_OPTIONS } from "@/mocks/holdings";
import { estimateEarnings } from "@/lib/estimate";
import { addDays, formatINR, formatShortDate } from "@/lib/format";
import { track } from "@/lib/track";
import { StatusBanner } from "@/components/StatusBanner";
import { IllustrativeTag } from "@/components/IllustrativeTag";

export function OrderTicketPage() {
  const { symbol = "RELIANCE" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const {
    holdings,
    orders,
    draft,
    demoUnavailableSymbol,
    startDraft,
    updateDraft,
    refreshHoldings,
  } = useSlbmStore();

  const holding = holdings.find(
    (h) => h.symbol.toLowerCase() === symbol.toLowerCase()
  );

  const prefillParam = searchParams.get("qty");
  const prefillQty = prefillParam ? parseInt(prefillParam, 10) : undefined;

  const [qtyInput, setQtyInput] = useState<string>("");
  const [lotNotice, setLotNotice] = useState<string | null>(null);
  const [customFeeInput, setCustomFeeInput] = useState<string>(
    holding ? holding.marketFeePct.toFixed(1) : "1.8"
  );

  useEffect(() => {
    if (!holding) return;
    const alreadyPlaced =
      draft !== null &&
      orders.some((o) => o.idempotencyKey === draft.idempotencyKey);
    if (
      !draft ||
      alreadyPlaced ||
      draft.symbol !== holding.symbol ||
      (prefillQty !== undefined && draft.qty !== prefillQty)
    ) {
      const created = startDraft(holding.symbol, prefillQty);
      if (created) setQtyInput(String(created.qty));
    } else {
      setQtyInput(String(draft.qty));
    }
    track("slbm_ticket_opened", { symbol: holding.symbol });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding?.symbol, prefillQty]);

  const draftQty = draft?.qty;
  useEffect(() => {
    if (draftQty !== undefined) setQtyInput(String(draftQty));
  }, [draftQty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate("/slbm");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  if (!holding || !holding.eligible || !draft) {
    return (
      <div className="min-h-screen bg-ground text-text p-6 flex items-center justify-center">
        <div className="bg-surface p-6 max-w-md w-full space-y-4">
          <h1 className="text-h2">Stock not eligible for lending</h1>
          <p className="text-base text-text-2">
            Please choose an eligible stock from your holdings or the SLBM page.
          </p>
          <Link to="/slbm" className="btn-primary w-full">
            Back to SLBM
          </Link>
        </div>
      </div>
    );
  }

  const isUnavailable = demoUnavailableSymbol === holding.symbol;
  const freeQty = isUnavailable
    ? 0
    : Math.max(0, holding.totalQty - holding.pledgedQty);
  const maxLotQty =
    Math.floor(freeQty / holding.lotSize) * holding.lotSize || 0;

  const todayDate = formatShortDate(new Date());
  const lockEndDate = formatShortDate(addDays(new Date(), draft.tenureDays));
  const activeFeeBand: [number, number] =
    draft.feeMode === "custom"
      ? [Math.max(0.1, draft.feePct - 0.1), draft.feePct + 0.1]
      : holding.feeBandPct;

  const est = estimateEarnings(
    draft.qty,
    holding.price,
    activeFeeBand,
    draft.tenureDays
  );

  // Fee gauge & match likelihood (illustrative)
  const bandMin = holding.feeBandPct[0];
  const bandMax = holding.feeBandPct[1];
  const gaugeMin = Math.max(0.5, Number((bandMin - 0.4).toFixed(1)));
  const gaugeMax = Number((bandMax + 0.6).toFixed(1));
  const feePosPct = Math.min(
    100,
    Math.max(
      0,
      ((draft.feePct - gaugeMin) / Math.max(0.1, gaugeMax - gaugeMin)) * 100
    )
  );
  const matchLikelihood =
    draft.feePct <= holding.marketFeePct
      ? "High"
      : draft.feePct <= bandMax
      ? "Medium"
      : "Low";

  const stepQty = (deltaLots: number) => {
    setLotNotice(null);
    const next = draft.qty + deltaLots * holding.lotSize;
    const clamped = Math.max(
      holding.lotSize,
      Math.min(holding.totalQty, next)
    );
    updateDraft({ qty: clamped });
    track("slbm_ticket_field_changed", {
      field: "qty",
      value: clamped,
      symbol: holding.symbol,
    });
  };

  const commitQtyInput = (rawStr: string) => {
    const parsed = parseInt(rawStr, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setQtyInput(String(draft.qty));
      return;
    }
    const clampedRaw = Math.min(holding.totalQty, Math.max(holding.lotSize, parsed));
    const rounded = Math.max(
      holding.lotSize,
      Math.min(
        holding.totalQty,
        Math.round(clampedRaw / holding.lotSize) * holding.lotSize
      )
    );

    if (rounded !== parsed && holding.lotSize > 1) {
      setLotNotice(
        `Adjusted from ${parsed} to ${rounded} shares to match ${holding.symbol} lot size of ${holding.lotSize}.`
      );
    } else if (parsed > holding.totalQty) {
      setLotNotice(
        `Capped at ${holding.totalQty} shares (your total ${holding.symbol} holding).`
      );
    } else {
      setLotNotice(null);
    }

    updateDraft({ qty: rounded });
    setQtyInput(String(rounded));
    track("slbm_ticket_field_changed", {
      field: "qty_input",
      value: rounded,
      symbol: holding.symbol,
    });
  };

  const handleMaxEligible = () => {
    setLotNotice(null);
    const target = Math.max(holding.lotSize, maxLotQty);
    updateDraft({ qty: target });
    track("slbm_ticket_field_changed", {
      field: "qty_max",
      value: target,
      symbol: holding.symbol,
    });
  };

  const handleTenureChange = (months: 1 | 2 | 3, days: number) => {
    updateDraft({ tenureMonths: months, tenureDays: days });
    track("slbm_ticket_field_changed", {
      field: "tenure",
      value: months,
      symbol: holding.symbol,
    });
  };

  const handleFeeMode = (mode: "market" | "custom") => {
    const feePct =
      mode === "market"
        ? holding.marketFeePct
        : parseFloat(customFeeInput) || holding.marketFeePct;
    updateDraft({ feeMode: mode, feePct });
    track("slbm_ticket_field_changed", {
      field: "feeMode",
      value: mode,
      symbol: holding.symbol,
    });
  };

  const handleCustomFeeChange = (val: string) => {
    setCustomFeeInput(val);
    const parsed = parseFloat(val);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 25) {
      updateDraft({ feeMode: "custom", feePct: parsed });
      track("slbm_ticket_field_changed", {
        field: "feePct",
        value: parsed,
        symbol: holding.symbol,
      });
    }
  };

  return (
    <div className="min-h-screen bg-black/40 flex items-end md:items-center justify-center md:p-6">
      <motion.div
        initial={reduceMotion ? false : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-title"
        className="w-full md:max-w-xl bg-surface text-text max-h-[94vh] overflow-y-auto brutal-card-lg"
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-ground-alt px-6 py-3.5 border-b-2 border-text flex items-center justify-between">
          <div>
            <div className="text-small text-text-2 font-mono font-medium">
              Step 1 of 2 · Lend order ticket
            </div>
            <h1 id="ticket-title" className="text-h2">
              {holding.symbol} · {formatINR(holding.price)}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/slbm")}
            aria-label="Close order ticket"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-text bg-ground hover:bg-surface shadow-[2px_2px_0_0_#04080F]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 pb-20 md:pb-5 space-y-4">
          {/* F4: Shares unavailable at order time */}
          {isUnavailable && (
            <StatusBanner
              tone="error"
              statusLabel="Shares unavailable (F4)"
              title="No free shares available right now"
              description="Your shares were sold, pledged, or blocked since the last estimate."
              primaryAction={
                <button
                  type="button"
                  onClick={refreshHoldings}
                  className="btn-primary"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Refresh free quantity</span>
                </button>
              }
              secondaryAction={
                <Link to="/holdings" className="btn-secondary">
                  View holdings
                </Link>
              }
            />
          )}

          {/* Decision 1: Quantity in lots */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="qty-input"
                className="text-small font-medium text-text inline-flex items-center gap-1.5 flex-wrap"
              >
                <span>
                  1. Quantity to lend{" "}
                  {holding.lotSize > 1
                    ? `(lots of ${holding.lotSize})`
                    : "(shares)"}
                </span>
                {holding.lotSize > 1 && <IllustrativeTag />}
              </label>
              <span className="text-small text-text-3 font-mono">
                Free: {freeQty} / {holding.totalQty}
              </span>
            </div>

            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => stepQty(-1)}
                disabled={isUnavailable || draft.qty <= holding.lotSize}
                aria-label="Decrease quantity"
                className="min-w-[48px] min-h-[48px] bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] flex items-center justify-center hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex-1 min-w-0 min-h-[48px] bg-ground border-2 border-text px-3 flex items-center justify-between font-mono">
                <input
                  id="qty-input"
                  type="number"
                  min={holding.lotSize}
                  max={holding.totalQty}
                  step={holding.lotSize}
                  disabled={isUnavailable}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  onBlur={() => commitQtyInput(qtyInput)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      commitQtyInput(qtyInput);
                    }
                  }}
                  aria-label="Quantity in shares"
                  className="flex-1 min-w-0 bg-transparent font-mono text-lg font-medium text-text focus:outline-none"
                />
                <span className="hidden sm:inline text-small text-text-3 shrink-0 ml-2">
                  shares
                </span>
              </div>

              <button
                type="button"
                onClick={() => stepQty(1)}
                disabled={isUnavailable || draft.qty >= holding.totalQty}
                aria-label="Increase quantity"
                className="min-w-[48px] min-h-[48px] bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] flex items-center justify-center hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleMaxEligible}
                disabled={isUnavailable}
                className="min-h-[48px] px-4 bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] font-mono text-small font-semibold hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none shrink-0"
              >
                Max eligible
              </button>
            </div>

            {holding.lotSize > 1 && (
              <p className="text-small text-text-3 font-mono">
                Lot hint: enter multiples of {holding.lotSize} shares. Non-lot
                entries round automatically.
              </p>
            )}

            {lotNotice && (
              <p
                role="status"
                className="text-small text-status-warn bg-status-warn-tint p-2.5 font-mono"
              >
                {lotNotice}
              </p>
            )}

            {holding.pledgedQty > 0 && draft.qty > freeQty && !isUnavailable && (
              <p className="text-small text-status-warn bg-status-warn-tint p-2.5 font-mono">
                Note: {holding.pledgedQty} of your {holding.totalQty} shares are
                pledged. Submitting {draft.qty} will trigger a DP rejection (F1)
                so you can see the 1-tap fix.
              </p>
            )}
          </div>

          {/* Decision 2: Tenure (3 equal-width square cells with visible separators) */}
          <div className="space-y-2">
            <div className="text-small font-medium text-text">
              2. Lending tenure
            </div>
            <div
              className="grid grid-cols-3 divide-x-2 divide-text bg-ground border-2 border-text shadow-[3px_3px_0_0_#04080F]"
              role="group"
              aria-label="Tenure presets"
            >
              {TENURE_OPTIONS.map((opt) => {
                const selected = draft.tenureMonths === opt.months;
                return (
                  <button
                    key={opt.months}
                    type="button"
                    onClick={() => handleTenureChange(opt.months, opt.days)}
                    aria-pressed={selected}
                    className={`min-h-[68px] h-full p-2 sm:p-3 text-left flex flex-col justify-between transition-colors ${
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
                        {opt.days} days
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Decision 3: Fee (2 equal-width square cells with visible separator) */}
          <div className="space-y-2">
            <div className="text-small font-medium text-text">
              3. Lending fee
            </div>
            <div
              className="grid grid-cols-2 divide-x-2 divide-text bg-ground border-2 border-text shadow-[3px_3px_0_0_#04080F]"
              role="group"
              aria-label="Fee preference"
            >
              <button
                type="button"
                onClick={() => handleFeeMode("market")}
                aria-pressed={draft.feeMode === "market"}
                className={`min-h-[68px] h-full p-3 text-left flex flex-col justify-between transition-colors ${
                  draft.feeMode === "market"
                    ? "bg-ground-alt font-medium"
                    : "hover:bg-surface/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="font-mono text-small font-medium text-text">
                    Market-based ({holding.marketFeePct.toFixed(1)}% p.a.)
                  </span>
                  {draft.feeMode === "market" && (
                    <Check className="w-4 h-4 shrink-0 text-text" aria-hidden="true" />
                  )}
                </div>
                <span className="inline-block w-fit font-display text-[13px] font-semibold px-1.5 py-0.5 border-2 border-text bg-accent text-text mt-1">
                  Recommended
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleFeeMode("custom")}
                aria-pressed={draft.feeMode === "custom"}
                className={`min-h-[68px] h-full p-3 text-left flex flex-col justify-between transition-colors ${
                  draft.feeMode === "custom"
                    ? "bg-ground-alt font-medium"
                    : "hover:bg-surface/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="font-mono text-small font-medium text-text">
                    Set my own
                  </span>
                  {draft.feeMode === "custom" && (
                    <Check className="w-4 h-4 shrink-0 text-text" aria-hidden="true" />
                  )}
                </div>
                <span className="text-[13px] font-mono text-text-3 mt-1">
                  Custom % p.a.
                </span>
              </button>
            </div>

            {draft.feeMode === "custom" && (
              <div className="pt-2">
                <label
                  htmlFor="custom-fee-input"
                  className="block text-small font-medium text-text mb-1"
                >
                  Annualised lending fee (% p.a.)
                </label>
                <input
                  id="custom-fee-input"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="25"
                  value={customFeeInput}
                  onChange={(e) => handleCustomFeeChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-ground border border-hairline font-mono text-base"
                />
              </div>
            )}
          </div>

          {/* Read-only visual (b): Your fee vs market band gauge */}
          <div className="bg-ground p-4 border-2 border-text space-y-2">
            <div className="flex items-center justify-between gap-2 text-small font-mono">
              <span className="text-text-2">Your fee vs market band</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-text">
                <span>Match likelihood: {matchLikelihood}</span>
                <IllustrativeTag />
              </span>
            </div>
            <div className="relative h-4 bg-surface border-2 border-text">
              {/* Market band fill */}
              <div
                className="absolute top-0 bottom-0 bg-accent"
                style={{
                  left: `${((bandMin - gaugeMin) / (gaugeMax - gaugeMin)) * 100}%`,
                  width: `${((bandMax - bandMin) / (gaugeMax - gaugeMin)) * 100}%`,
                }}
              />
              {/* Chosen fee marker */}
              <div
                className="absolute top-0 bottom-0 w-2 bg-text"
                style={{ left: `calc(${feePosPct}% - 4px)` }}
              />
            </div>
            <div className="flex justify-between text-[13px] font-mono text-text-3">
              <span>{gaugeMin.toFixed(1)}%</span>
              <span>
                Market band: {bandMin.toFixed(1)}%–{bandMax.toFixed(1)}%
              </span>
              <span>{gaugeMax.toFixed(1)}%</span>
            </div>
          </div>

          {/* Read-only visual (a): Lock-in timeline bar */}
          <div className="bg-ground p-4 border-2 border-text space-y-2">
            <div className="flex items-center justify-between text-small font-mono">
              <span className="text-text-2">Lock-in &amp; fee accrual</span>
              <span className="font-medium text-text">
                {draft.tenureDays} days
              </span>
            </div>
            <div className="h-3 bg-surface border-2 border-text flex">
              <div className="w-full bg-accent border-r-2 border-text" />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[13px] font-mono text-text-3">
              <span>Start: {todayDate}</span>
              <span>Return: {lockEndDate}</span>
            </div>
          </div>

          {/* Read-only visual (d): You can't sell these shares meanwhile */}
          <div className="bg-ground-alt p-4 border-2 border-text flex items-start gap-3">
            <Lock className="w-5 h-5 shrink-0 mt-0.5 text-text" aria-hidden="true" />
            <div className="text-small text-text-2">
              <strong className="text-text">
                You can&apos;t sell these shares meanwhile.
              </strong>{" "}
              Matched shares stay locked until {lockEndDate} (or until an early
              recall settles).
            </div>
          </div>

          {/* Live summary card in Mono */}
          <div className="bg-ground p-5 brutal-card space-y-2.5 font-mono">
            <div className="text-small uppercase tracking-wider text-text-3">
              Live order summary
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Shares locked</span>
              <span className="font-medium text-right">
                {draft.qty} {holding.symbol}
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Est. earnings range</span>
              <span className="font-medium text-right">
                {est.formattedRange}
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Lock-in end date</span>
              <span className="font-medium text-right">{lockEndDate}</span>
            </div>
            <div className="pt-2 border-t border-hairline text-small text-text-2">
              Estimate, not guaranteed ({est.timestamp}).
            </div>
          </div>

          {/* Continue to Review */}
          <button
            type="button"
            disabled={isUnavailable}
            aria-disabled={isUnavailable}
            onClick={() => navigate("/slbm/review")}
            className="btn-primary w-full"
          >
            Review lending order
          </button>
        </div>
      </motion.div>
    </div>
  );
}
