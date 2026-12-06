import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Lock, Minus, Plus, RefreshCw, X } from "lucide-react";
import { useSlbmStore } from "@/state/store";
import { TENURE_OPTIONS } from "@/mocks/holdings";
import {
  estimateEarnings,
  getSeriesFeeBand,
  getSeriesMarketFee,
} from "@/lib/estimate";
import { formatINR, formatShortDate } from "@/lib/format";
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
    demoScenario,
    startDraft,
    updateDraft,
    refreshHoldings,
  } = useSlbmStore();

  const holding = holdings.find(
    (h) => h.symbol.toLowerCase() === symbol.toLowerCase()
  );

  const prefillParam = searchParams.get("qty");
  const prefillQty = prefillParam ? parseInt(prefillParam, 10) : undefined;
  const seriesParam =
    searchParams.get("series") ?? searchParams.get("tenure") ?? undefined;

  const [qtyInput, setQtyInput] = useState<string>("");
  const [customFeeInput, setCustomFeeInput] = useState<string>("");

  useEffect(() => {
    if (!holding) return;
    const alreadyPlaced =
      draft !== null &&
      orders.some((o) => o.idempotencyKey === draft.idempotencyKey);
    const seriesMismatch =
      seriesParam !== undefined &&
      draft !== null &&
      draft.seriesCode.toLowerCase() !== seriesParam.toLowerCase() &&
      String(draft.tenureMonths) !== seriesParam;

    if (
      !draft ||
      alreadyPlaced ||
      draft.symbol !== holding.symbol ||
      (prefillQty !== undefined && draft.qty !== prefillQty) ||
      seriesMismatch
    ) {
      const created = startDraft(holding.symbol, prefillQty, seriesParam);
      if (created) {
        setQtyInput(String(created.qty));
        setCustomFeeInput(created.feePerShare.toFixed(1));
      }
    } else {
      setQtyInput(String(draft.qty));
      setCustomFeeInput(draft.feePerShare.toFixed(1));
    }
    track("slbm_ticket_opened", {
      symbol: holding.symbol,
      seriesCode: seriesParam ?? draft?.seriesCode ?? "SLBS-MAR27",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding?.symbol, prefillQty, seriesParam]);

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
        <div className="bg-surface brutal-card p-6 max-w-md w-full space-y-4">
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
  const availableQty = isUnavailable ? 0 : holding.availableQty;

  const activeSeries =
    TENURE_OPTIONS.find((t) => t.code === draft.seriesCode) ?? TENURE_OPTIONS[2];
  const seriesMarketFee = getSeriesMarketFee(
    holding.marketFeePerShare,
    activeSeries.feeScale
  );
  const seriesFeeBand = getSeriesFeeBand(
    holding.feePerShareBand,
    activeSeries.feeScale
  );

  const maxQty =
    demoScenario === "f1_rejected" && holding.pledgedQty > 0
      ? holding.totalQty
      : availableQty;

  // Strict inline quantity validation (no silent reset)
  const parsedQty = Number(qtyInput);
  const isQtyWhole =
    qtyInput.trim() !== "" &&
    Number.isInteger(parsedQty) &&
    !Number.isNaN(parsedQty);
  let qtyError: string | null = null;
  if (!isUnavailable) {
    if (availableQty === 0) {
      qtyError =
        "0 available shares left to lend (all shares are pledged, reserved, or currently lent).";
    } else if (!isQtyWhole || parsedQty < 1) {
      qtyError = "Enter a whole number of at least 1 share.";
    } else if (parsedQty > maxQty) {
      qtyError = `Exceeds available shares (${availableQty} available of ${holding.totalQty} total).`;
    }
  }

  // Strict inline custom fee validation (never silently keep old fee when input is invalid)
  const parsedFee = parseFloat(customFeeInput);
  let feeError: string | null = null;
  if (draft.feeMode === "custom") {
    if (
      customFeeInput.trim() === "" ||
      Number.isNaN(parsedFee) ||
      parsedFee < 0.5 ||
      parsedFee > 500
    ) {
      feeError = `Enter a valid lending fee between ₹0.5 and ${formatINR(500)} per share.`;
    }
  }

  const isFormValid = !isUnavailable && qtyError === null && feeError === null;

  const todayDate = formatShortDate(new Date());
  const effectiveQty = qtyError === null ? parsedQty : 0;
  const effectiveFee =
    draft.feeMode === "market"
      ? seriesMarketFee
      : feeError === null
      ? parsedFee
      : 0;

  const activeFeeBand: [number, number] =
    draft.feeMode === "custom"
      ? [
          Math.max(0.5, Number((effectiveFee * 0.9).toFixed(1))),
          Number((effectiveFee * 1.1).toFixed(1)),
        ]
      : seriesFeeBand;

  const est = estimateEarnings(effectiveQty, activeFeeBand, 1);

  // Fee gauge & match likelihood (illustrative, in ₹/share)
  const bandMin = seriesFeeBand[0];
  const bandMax = seriesFeeBand[1];
  const gaugeMin = Math.max(0.5, Number((bandMin * 0.7).toFixed(1)));
  const gaugeMax = Number((bandMax * 1.3).toFixed(1));
  const feePosPct = Math.min(
    100,
    Math.max(
      0,
      ((effectiveFee - gaugeMin) / Math.max(0.1, gaugeMax - gaugeMin)) * 100
    )
  );
  const matchLikelihood =
    effectiveFee <= 0
      ? "Invalid"
      : effectiveFee <= seriesMarketFee
      ? "High"
      : effectiveFee <= bandMax
      ? "Medium"
      : "Low";

  const stepQty = (delta: number) => {
    const base = isQtyWhole && parsedQty >= 1 ? parsedQty : 1;
    const clamped = Math.max(1, Math.min(availableQty, base + delta));
    setQtyInput(String(clamped));
    updateDraft({ qty: clamped });
    track("slbm_ticket_field_changed", {
      field: "qty",
      value: clamped,
      symbol: holding.symbol,
    });
  };

  const handleQtyChange = (rawStr: string) => {
    setQtyInput(rawStr);
    const n = Number(rawStr);
    if (
      rawStr.trim() !== "" &&
      Number.isInteger(n) &&
      n >= 1 &&
      n <= availableQty
    ) {
      updateDraft({ qty: n });
      track("slbm_ticket_field_changed", {
        field: "qty_input",
        value: n,
        symbol: holding.symbol,
      });
    } else {
      updateDraft({ qty: 0 });
    }
  };

  const handleMaxEligible = () => {
    setQtyInput(String(availableQty));
    updateDraft({ qty: availableQty });
    track("slbm_ticket_field_changed", {
      field: "qty_max",
      value: availableQty,
      symbol: holding.symbol,
    });
  };

  const handleSeriesChange = (opt: (typeof TENURE_OPTIONS)[number]) => {
    const nextBand = getSeriesFeeBand(holding.feePerShareBand, opt.feeScale);
    const nextMarketFee = getSeriesMarketFee(
      holding.marketFeePerShare,
      opt.feeScale
    );
    const nextFee =
      draft.feeMode === "market"
        ? nextMarketFee
        : feeError === null
        ? parsedFee
        : nextMarketFee;

    if (draft.feeMode === "market") {
      setCustomFeeInput(nextMarketFee.toFixed(1));
    }

    updateDraft({
      seriesCode: opt.code,
      tenureMonths: opt.months,
      tenureDays: opt.daysToExpiry,
      reverseLegDate: opt.reverseLegDate,
      feePerShareBand: nextBand,
      feePerShare: nextFee,
    });
    track("slbm_ticket_field_changed", {
      field: "series",
      value: opt.code,
      symbol: holding.symbol,
    });
  };

  const handleFeeMode = (mode: "market" | "custom") => {
    if (mode === "market") {
      setCustomFeeInput(seriesMarketFee.toFixed(1));
      updateDraft({ feeMode: "market", feePerShare: seriesMarketFee });
    } else {
      const parsed = parseFloat(customFeeInput);
      updateDraft({
        feeMode: "custom",
        feePerShare:
          !Number.isNaN(parsed) && parsed >= 0.5 && parsed <= 500 ? parsed : 0,
      });
    }
    track("slbm_ticket_field_changed", {
      field: "feeMode",
      value: mode,
      symbol: holding.symbol,
    });
  };

  const handleCustomFeeChange = (val: string) => {
    setCustomFeeInput(val);
    const parsed = parseFloat(val);
    if (
      val.trim() !== "" &&
      !Number.isNaN(parsed) &&
      parsed >= 0.5 &&
      parsed <= 500
    ) {
      updateDraft({ feeMode: "custom", feePerShare: parsed });
      track("slbm_ticket_field_changed", {
        field: "feePerShare",
        value: parsed,
        symbol: holding.symbol,
      });
    } else {
      updateDraft({ feeMode: "custom", feePerShare: 0 });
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
              title="No available shares right now"
              description="Your shares were sold, pledged, or reserved since the last estimate."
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

          {/* Decision 1: Quantity */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="qty-input"
                className="text-small font-medium text-text"
              >
                1. Quantity to lend (shares)
              </label>
              <span className="text-small text-text-3 font-mono">
                Available: {availableQty} / {holding.totalQty}
              </span>
            </div>

            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => stepQty(-1)}
                disabled={isUnavailable || availableQty === 0 || parsedQty <= 1}
                aria-label="Decrease quantity"
                className="min-w-[48px] min-h-[48px] bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] flex items-center justify-center hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex-1 min-w-0 min-h-[48px] bg-ground border-2 border-text px-3 flex items-center justify-between font-mono">
                <input
                  id="qty-input"
                  type="number"
                  min={1}
                  max={Math.max(1, availableQty)}
                  step={1}
                  disabled={isUnavailable || availableQty === 0}
                  value={isUnavailable ? "0" : qtyInput}
                  onChange={(e) => handleQtyChange(e.target.value)}
                  aria-label="Quantity in shares"
                  aria-invalid={qtyError !== null}
                  className="flex-1 min-w-0 bg-transparent font-mono text-lg font-medium text-text focus:outline-none"
                />
                <span className="hidden sm:inline text-small text-text-3 shrink-0 ml-2">
                  shares
                </span>
              </div>

              <button
                type="button"
                onClick={() => stepQty(1)}
                disabled={
                  isUnavailable ||
                  availableQty === 0 ||
                  (isQtyWhole && parsedQty >= availableQty)
                }
                aria-label="Increase quantity"
                className="min-w-[48px] min-h-[48px] bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] flex items-center justify-center hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleMaxEligible}
                disabled={isUnavailable || availableQty === 0}
                className="min-h-[48px] px-4 bg-ground border-2 border-text shadow-[2px_2px_0_0_#04080F] font-mono text-small font-semibold hover:bg-ground-alt disabled:opacity-40 disabled:shadow-none shrink-0"
              >
                Max eligible
              </button>
            </div>

            {qtyError && (
              <p
                role="alert"
                className="text-small text-status-error bg-status-error-tint border-2 border-status-error p-2.5 font-mono"
              >
                {qtyError}
              </p>
            )}
          </div>

          {/* Decision 2: Fixed Monthly Series */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-small font-medium text-text">
              <span>2. SLBS contract series</span>
              <span className="font-mono text-text-3">{activeSeries.code}</span>
            </div>
            <div
              className="grid grid-cols-3 divide-x-2 divide-text bg-ground border-2 border-text shadow-[3px_3px_0_0_#04080F]"
              role="group"
              aria-label="Contract series presets"
            >
              {TENURE_OPTIONS.map((opt) => {
                const selected = draft.seriesCode === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleSeriesChange(opt)}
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
                        Exp {opt.reverseLegDate}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Decision 3: Per-Share Lending Fee (₹/share) */}
          <div className="space-y-2">
            <div className="text-small font-medium text-text">
              3. Lending fee (₹ per share)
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
                    Market (₹{seriesMarketFee.toFixed(1)}/sh)
                  </span>
                  {draft.feeMode === "market" && (
                    <Check className="w-4 h-4 shrink-0 text-text" aria-hidden="true" />
                  )}
                </div>
                <span className="inline-block w-fit font-display text-[13px] font-medium px-1.5 py-0.5 border-2 border-text bg-accent text-text mt-1">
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
                  Custom ₹/share
                </span>
              </button>
            </div>

            {draft.feeMode === "custom" && (
              <div className="pt-2 space-y-2">
                <label
                  htmlFor="custom-fee-input"
                  className="block text-small font-medium text-text"
                >
                  Lending fee (₹ per share)
                </label>
                <input
                  id="custom-fee-input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="500"
                  value={customFeeInput}
                  onChange={(e) => handleCustomFeeChange(e.target.value)}
                  aria-invalid={feeError !== null}
                  className="w-full min-h-[44px] px-3 bg-ground border-2 border-text font-mono text-base"
                />
                {feeError && (
                  <p
                    role="alert"
                    className="text-small text-status-error bg-status-error-tint border-2 border-status-error p-2.5 font-mono"
                  >
                    {feeError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Read-only visual: Your fee vs market band gauge */}
          <div className="bg-ground p-4 border-2 border-text space-y-2">
            <div className="flex items-center justify-between gap-2 text-small font-mono">
              <span className="text-text-2">Your fee vs market band</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-text">
                <span>Match likelihood: {matchLikelihood}</span>
                <IllustrativeTag />
              </span>
            </div>
            <div className="relative h-4 bg-surface border-2 border-text">
              <div
                className="absolute top-0 bottom-0 bg-accent"
                style={{
                  left: `${((bandMin - gaugeMin) / (gaugeMax - gaugeMin)) * 100}%`,
                  width: `${((bandMax - bandMin) / (gaugeMax - gaugeMin)) * 100}%`,
                }}
              />
              {effectiveFee > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-2 bg-text"
                  style={{ left: `calc(${feePosPct}% - 4px)` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[13px] font-mono text-text-3">
              <span>₹{gaugeMin.toFixed(1)}/sh</span>
              <span>
                Market band: ₹{bandMin.toFixed(1)}–₹{bandMax.toFixed(1)}/sh
              </span>
              <span>₹{gaugeMax.toFixed(1)}/sh</span>
            </div>
          </div>

          {/* Read-only visual: Fixed Series Reverse-Leg Timeline */}
          <div className="bg-ground p-4 border-2 border-text space-y-2">
            <div className="flex items-center justify-between text-small font-mono">
              <span className="text-text-2">Series reverse-leg expiry</span>
              <span className="font-medium text-text">
                {activeSeries.code}
              </span>
            </div>
            <div className="h-3 bg-surface border-2 border-text flex">
              <div className="w-full bg-accent border-r-2 border-text" />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[13px] font-mono text-text-3">
              <span>First leg: {todayDate}</span>
              <span>Reverse leg: {activeSeries.reverseLegDate}</span>
            </div>
          </div>

          {/* Non-sellable notice */}
          <div className="bg-ground-alt p-4 border-2 border-text flex items-start gap-3">
            <Lock className="w-5 h-5 shrink-0 mt-0.5 text-text" aria-hidden="true" />
            <div className="text-small text-text-2">
              <strong className="text-text">
                You can&apos;t sell these shares meanwhile.
              </strong>{" "}
              Matched shares stay locked until reverse-leg settlement on{" "}
              {activeSeries.reverseLegDate} (or until an early recall settles).
            </div>
          </div>

          {/* Live summary card in Mono */}
          <div className="bg-ground p-5 brutal-card space-y-2.5 font-mono">
            <div className="text-small uppercase tracking-wider text-text-3">
              Live order summary
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Shares to lend</span>
              <span className="font-medium text-right">
                {effectiveQty} {holding.symbol}
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Fee per share</span>
              <span className="font-medium text-right">
                {effectiveFee > 0 ? `₹${effectiveFee.toFixed(1)}/share` : "Invalid"}
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Est. gross lending fee</span>
              <span className="font-medium text-right">
                {est.formattedRange}
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Charges &amp; taxes</span>
              <span className="text-right text-text-3">
                Subject to confirmation
              </span>
            </div>
            <div className="flex justify-between text-small">
              <span className="text-text-2">Reverse-leg date</span>
              <span className="font-medium text-right">
                {activeSeries.reverseLegDate}
              </span>
            </div>
            <div className="pt-2 border-t border-hairline text-small text-text-2">
              Gross estimate before brokerage, exchange, DP &amp; GST charges;
              not guaranteed ({est.timestamp}).
            </div>
          </div>

          {/* Continue to Review */}
          <button
            type="button"
            disabled={!isFormValid}
            aria-disabled={!isFormValid}
            onClick={() => {
              if (isFormValid) navigate("/slbm/review");
            }}
            className="btn-primary w-full"
          >
            Review lending order
          </button>
        </div>
      </motion.div>
    </div>
  );
}
