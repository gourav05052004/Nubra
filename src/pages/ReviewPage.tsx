import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { addDays, formatINR, formatShortDate } from "@/lib/format";
import { track } from "@/lib/track";

interface ReceiptRowProps {
  label: string;
  value: string;
  bold?: boolean;
}

function ReceiptRow({ label, value, bold = false }: ReceiptRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-2 font-mono text-small">
      <span className="text-text-2">{label}</span>
      <span
        className="flex-1 border-b border-dotted border-text-3/50 min-w-[8px]"
        aria-hidden="true"
      />
      <span
        className={`text-right ${
          bold ? "font-medium text-base text-text" : "font-medium text-text"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function ReviewPage() {
  const navigate = useNavigate();
  const { draft, placeOrder, addToast } = useSlbmStore();
  const [consented, setConsented] = useState(false);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!draft && !placing) {
      addToast("Session reset. Start again.", "info");
      navigate("/slbm", { replace: true });
    }
  }, [draft, placing, addToast, navigate]);

  if (!draft) {
    return null;
  }

  const feeBand: [number, number] =
    draft.feeMode === "custom"
      ? [Math.max(0.1, draft.feePct - 0.1), draft.feePct + 0.1]
      : draft.feeBandPct;

  const est = estimateEarnings(
    draft.qty,
    draft.price,
    feeBand,
    draft.tenureDays
  );
  const lockEndDate = formatShortDate(addDays(new Date(), draft.tenureDays));

  const handleToggleConsent = (checked: boolean) => {
    setConsented(checked);
    if (checked) {
      track("slbm_consent_checked", { symbol: draft.symbol });
    }
  };

  const handlePlace = () => {
    if (!consented || placing) return;
    setPlacing(true);
    const result = placeOrder();
    if (result) {
      navigate(`/slbm/order/${result.order.id}`);
    } else {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1 container-page py-8 space-y-6">
        <div>
          <Link
            to={`/slbm/lend/${draft.symbol}`}
            className="inline-flex items-center gap-2 text-small text-text-2 hover:text-text min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Edit order ticket</span>
          </Link>
        </div>

        <div>
          <div className="text-small uppercase tracking-wider text-text-3 font-mono mb-1">
            Step 2 of 2 · Review &amp; consent
          </div>
          <h1 className="text-h1 mb-2">Review &amp; confirm</h1>
          <p className="text-base text-text-2 max-w-2xl">
            Check the receipt ledger and trade-offs before placing your SLBM
            lending order.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Receipt-style ledger slip */}
          <div className="lg:col-span-7 bg-surface brutal-card-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b-2 border-text pb-3">
              <div>
                <div className="text-small uppercase tracking-wider text-text-3">
                  SLBM Order Ledger Slip
                </div>
                <div className="font-display font-semibold text-lg text-text">
                  {draft.symbol} · {draft.name}
                </div>
              </div>
              <IllustrativeTag variant="badge" />
            </div>

            <div className="space-y-3">
              <ReceiptRow label="Stock symbol" value={draft.symbol} />
              <ReceiptRow
                label="Quantity to lend"
                value={`${draft.qty} shares`}
              />
              <ReceiptRow
                label="Current value"
                value={formatINR(draft.qty * draft.price)}
              />
              <ReceiptRow
                label="Lending tenure"
                value={`${draft.tenureMonths} month(s) (${draft.tenureDays}d)`}
              />
              <ReceiptRow label="Scheduled return" value={lockEndDate} />
              <ReceiptRow
                label="Fee preference"
                value={`${
                  draft.feeMode === "market" ? "Market-based" : "Custom"
                } (${draft.feePct.toFixed(1)}% p.a.)`}
              />
            </div>

            <div className="pt-4 border-t-2 border-text space-y-2">
              <ReceiptRow
                label="Estimated earnings"
                value={est.formattedRange}
                bold
              />
              <div className="flex flex-wrap justify-between gap-2 text-[13px] font-mono text-text-3">
                <span>Estimate, not guaranteed</span>
                <span>{est.timestamp}</span>
              </div>
            </div>
          </div>

          {/* Right: Charges + Framed Consent + Place CTA */}
          <div className="lg:col-span-5 space-y-6">
            {/* Charges */}
            <div className="bg-surface brutal-card p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-small uppercase tracking-wider text-text-3">
                  Charges &amp; fees
                </span>
                <IllustrativeTag />
              </div>
              <div className="space-y-2">
                <ReceiptRow label="Nubra platform fee" value="₹0 (illustrative)" />
                <ReceiptRow
                  label="Exchange / DP charges"
                  value="At actuals"
                />
              </div>
            </div>

            {/* Required plain-language consent checkbox (clearly framed) */}
            <div className="bg-ground-alt brutal-card-lg p-6">
              <div className="text-small font-mono uppercase tracking-wider text-text font-semibold mb-3">
                Required consent
              </div>
              <label className="flex items-start gap-3 cursor-pointer">
                <span className="relative flex items-center justify-center w-6 h-6 mt-0.5 shrink-0 border-2 border-text bg-ground shadow-[2px_2px_0_0_#04080F] focus-within:outline focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2">
                  <input
                    type="checkbox"
                    checked={consented}
                    onChange={(e) => handleToggleConsent(e.target.checked)}
                    className="sr-only"
                  />
                  {consented && (
                    <Check className="w-4 h-4 text-text" aria-hidden="true" />
                  )}
                </span>
                <span className="text-small text-text leading-relaxed">
                  I understand that once matched, I{" "}
                  <strong>cannot sell or pledge</strong> these {draft.qty}{" "}
                  shares until {lockEndDate} (or until an early recall settles),
                  my <strong>voting rights pause</strong> while on loan, and
                  earnings are <strong>not guaranteed</strong> until a borrower
                  matches.
                </span>
              </label>
            </div>

            <button
              type="button"
              disabled={!consented || placing}
              aria-disabled={!consented || placing}
              onClick={handlePlace}
              className="btn-primary w-full"
            >
              {placing ? "Placing order…" : "Place lending order"}
            </button>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
