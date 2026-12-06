import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";

interface ReceiptRowProps {
  label: string;
  value: string;
  bold?: boolean;
}

function ReceiptRow({ label, value, bold = false }: ReceiptRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-small">
      <span className="font-display text-text-2">{label}</span>
      <span
        className="flex-1 border-b border-dotted border-text-3/50 min-w-[8px]"
        aria-hidden="true"
      />
      <span
        className={`font-mono text-right ${
          bold ? "font-semibold text-base text-text" : "font-medium text-text"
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
    if ((!draft || draft.qty <= 0 || draft.feePerShare <= 0) && !placing) {
      addToast("Session reset. Start again.", "info");
      navigate("/slbm", { replace: true });
    }
  }, [draft, placing, addToast, navigate]);

  if (!draft || draft.qty <= 0 || draft.feePerShare <= 0) {
    return null;
  }

  const feeBand: [number, number] =
    draft.feeMode === "custom"
      ? [
          Math.max(0.5, Number((draft.feePerShare * 0.9).toFixed(1))),
          Number((draft.feePerShare * 1.1).toFixed(1)),
        ]
      : draft.feePerShareBand;

  const est = estimateEarnings(draft.qty, feeBand, 1);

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
            Check the receipt ledger and trade-offs before placing your SLBS
            lending order.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Receipt-style ledger slip */}
          <div className="lg:col-span-7 bg-surface brutal-card-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b-2 border-text pb-3">
              <div>
                <div className="text-small uppercase tracking-wider text-text-3">
                  SLBS Order Ledger Slip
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
                label="Current holding value"
                value={formatINR(draft.qty * draft.price)}
              />
              <ReceiptRow
                label="Contract series"
                value={draft.seriesCode}
              />
              <ReceiptRow
                label="Reverse-leg date"
                value={draft.reverseLegDate}
              />
              <ReceiptRow
                label="Lending fee"
                value={`${
                  draft.feeMode === "market" ? "Market-based" : "Custom"
                } (₹${draft.feePerShare.toFixed(1)}/share)`}
              />
            </div>

            <div className="pt-4 border-t-2 border-text space-y-2.5">
              <ReceiptRow
                label="Est. gross lending fee"
                value={est.formattedRange}
                bold
              />
              <ReceiptRow
                label="Platform charges"
                value="Not calculated in this prototype"
              />
              <ReceiptRow
                label="Exchange / clearing charges"
                value="Not calculated in this prototype"
              />
              <ReceiptRow
                label="Est. net payout"
                value="Gross less applicable charges"
              />
              <div className="flex flex-wrap justify-between gap-2 text-[13px] font-mono text-text-3 pt-1">
                <span>Illustrative estimate, not guaranteed</span>
                <span>{est.timestamp}</span>
              </div>
            </div>
          </div>

          {/* Right: Charges + Framed Consent + Place CTA */}
          <div className="lg:col-span-5 space-y-6">
            {/* Charges */}
            <div className="bg-surface ledger-card-strong p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-small uppercase tracking-wider text-text-3 font-mono">
                  Charges &amp; deductions
                </span>
                <IllustrativeTag />
              </div>
              <div className="space-y-2">
                <ReceiptRow
                  label="Platform charges"
                  value="Not calculated in this prototype"
                />
                <ReceiptRow
                  label="Exchange / clearing / DP"
                  value="Not calculated in this prototype"
                />
              </div>
              <p className="text-[13px] text-text-2 pt-1 leading-relaxed">
                Exact fee schedule, GST, and statutory deductions are subject to
                exchange &amp; compliance confirmation before launch.
              </p>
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
                <span className="font-display text-small text-text leading-relaxed">
                  I understand that once matched, I{" "}
                  <strong>cannot sell or pledge</strong> these{" "}
                  <span className="font-mono font-semibold">{draft.qty}</span>{" "}
                  shares until reverse-leg settlement on{" "}
                  <span className="font-mono">{draft.reverseLegDate}</span> (or
                  until an early recall settles), my{" "}
                  <strong>voting rights pause</strong> while on loan, and
                  gross earnings are <strong>not guaranteed</strong> until a
                  borrower matches.
                </span>
              </label>
            </div>

            <button
              type="button"
              data-testid="place-order-btn"
              disabled={!consented || placing}
              aria-disabled={!consented || placing}
              onClick={handlePlace}
              className="btn-primary w-full"
            >
              {placing
                ? "Placing order…"
                : consented
                ? "Place lending order"
                : "Please acknowledge the lending risks to continue"}
            </button>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
