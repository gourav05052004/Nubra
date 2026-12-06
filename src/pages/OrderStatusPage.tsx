import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Bell, Clock } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { StatusTimeline } from "@/components/StatusTimeline";
import { StatusBanner } from "@/components/StatusBanner";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";

export function OrderStatusPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, dispatchOrderAction, scheduleLifecycle, addToast } = useSlbmStore();

  const order = orders.find((o) => o.id === id);

  const [editingFee, setEditingFee] = useState(false);
  const [newFeeInput, setNewFeeInput] = useState(
    order ? order.feePct.toFixed(1) : "1.5"
  );
  const [windowSeconds, setWindowSeconds] = useState(240);

  useEffect(() => {
    if (!order) {
      addToast("Session reset. Start again.", "info");
      navigate("/slbm", { replace: true });
    }
  }, [order, addToast, navigate]);

  useEffect(() => {
    if (order?.status !== "Pending") return;
    const timer = window.setInterval(() => {
      setWindowSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [order?.status]);

  if (!order) {
    return null;
  }

  const lowerSuggestedFee = Math.max(0.8, Number((order.feePct - 0.4).toFixed(1)));
  const lowerFeeEst = estimateEarnings(
    order.status === "PartiallyMatched"
      ? order.qty - order.matchedQty
      : order.qty,
    order.price,
    [lowerSuggestedFee - 0.1, lowerSuggestedFee + 0.1],
    order.tenureDays
  );

  const orderEst = estimateEarnings(
    order.qty,
    order.price,
    order.feeBandPct,
    order.tenureDays
  );

  const parsedCustomFee = parseFloat(newFeeInput);
  const validCustomFee =
    !Number.isNaN(parsedCustomFee) && parsedCustomFee > 0 ? parsedCustomFee : order.feePct;
  const modifiedFeeEst = estimateEarnings(
    order.status === "PartiallyMatched"
      ? Math.max(1, order.qty - order.matchedQty)
      : order.qty,
    order.price,
    [Math.max(0.1, validCustomFee - 0.1), validCustomFee + 0.1],
    order.tenureDays
  );

  const handleSaveModifiedFee = () => {
    const parsed = parseFloat(newFeeInput);
    if (!Number.isNaN(parsed) && parsed > 0) {
      dispatchOrderAction(order.id, { type: "MODIFY_FEE", feePct: parsed });
      setEditingFee(false);
      if (order.status === "Expired") {
        scheduleLifecycle(order.id, true);
      }
    }
  };

  const handleLowerFeeAndRetry = () => {
    dispatchOrderAction(order.id, {
      type: "MODIFY_FEE",
      feePct: lowerSuggestedFee,
    });
    if (order.status === "Expired") {
      scheduleLifecycle(order.id, true);
    }
  };

  const matchedPct =
    order.qty > 0 ? Math.round((order.matchedQty / order.qty) * 100) : 0;

  const mins = Math.floor(windowSeconds / 60);
  const secs = String(windowSeconds % 60).padStart(2, "0");

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1 container-page py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-small text-text-3 font-mono">
              Order {order.id}
            </div>
            <h1 className="text-h1">
              {order.symbol} · {order.qty} shares
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {(order.status === "Matched" || order.status === "Active") && (
              <span className="px-3 py-1.5 border-2 border-status-ok bg-status-ok-tint text-status-ok font-mono font-bold text-small tracking-wider shadow-[3px_3px_0_0_#04080F]">
                MATCHED
              </span>
            )}
            <div className="text-small font-mono text-text bg-surface px-3 py-1.5 border-2 border-text shadow-[2px_2px_0_0_#04080F]">
              Fee: {order.feePct.toFixed(1)}% p.a. · {order.tenureMonths}m
            </div>
          </div>
        </div>

        {/* Status-specific banners */}
        {order.status === "Checking" && (
          <StatusBanner
            tone="warn"
            statusLabel="Checking status (F7)"
            title="We're checking if your order went through"
            description="Your network timed out right after submit. Do not re-submit; your idempotent order key prevents duplicate orders. Auto-resolving…"
          />
        )}

        {order.status === "Submitted" && (
          <StatusBanner
            tone="info"
            statusLabel="Submitted"
            title="Sending order to exchange SLBM"
            description="Checking free demat quantity and registering your lending offer…"
          />
        )}

        {order.status === "Pending" && (
          <StatusBanner
            tone="info"
            statusLabel="Pending · Awaiting borrower"
            title="Order is live in the SLBM book"
            description="Waiting for a borrower to match. You can modify your fee or cancel anytime before matching."
            primaryAction={
              <button
                type="button"
                onClick={() => {
                  setNewFeeInput(order.feePct.toFixed(1));
                  setEditingFee((v) => !v);
                }}
                className="btn-secondary"
              >
                Modify fee
              </button>
            }
            secondaryAction={
              <button
                type="button"
                onClick={() =>
                  dispatchOrderAction(order.id, { type: "CANCEL" })
                }
                className="btn-secondary"
              >
                Cancel order
              </button>
            }
          />
        )}

        {/* F1: Order rejected */}
        {order.status === "Rejected" && (
          <StatusBanner
            tone="error"
            statusLabel="Order rejected (F1)"
            title={
              order.rejectionReason || "Order could not be accepted by DP"
            }
            description="Your order was not placed and no shares are locked. Adjust to your available free shares to re-open the ticket prefilled."
            primaryAction={
              order.suggestedQty && order.suggestedQty > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/slbm/lend/${order.symbol}?qty=${order.suggestedQty}`
                    )
                  }
                  className="btn-primary"
                >
                  Adjust to {order.suggestedQty} shares
                </button>
              ) : undefined
            }
            secondaryAction={
              <Link to="/holdings" className="btn-secondary">
                View holdings
              </Link>
            }
          />
        )}

        {/* F2: Expired / unmatched */}
        {order.status === "Expired" && (
          <StatusBanner
            tone="warn"
            statusLabel="Unmatched (F2)"
            title="No borrower yet. This is normal."
            description={`Borrower demand varies by stock and fee. Lowering your fee to ${lowerSuggestedFee.toFixed(
              1
            )}% (est. ${lowerFeeEst.formattedRange}) can improve match odds.`}
            primaryAction={
              <button
                type="button"
                onClick={handleLowerFeeAndRetry}
                className="btn-primary"
              >
                Lower fee to {lowerSuggestedFee.toFixed(1)}% (est.{" "}
                {lowerFeeEst.formattedRange})
              </button>
            }
            secondaryAction={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    dispatchOrderAction(order.id, { type: "SET_ALERT" })
                  }
                  className="btn-secondary"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>{order.alertSet ? "Alert set" : "Set alert"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatchOrderAction(order.id, { type: "CANCEL" })
                  }
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            }
          />
        )}

        {/* F3: Partial match */}
        {order.status === "PartiallyMatched" && (
          <div className="space-y-4">
            <StatusBanner
              tone="warn"
              statusLabel="Partially matched (F3)"
              title={`${order.matchedQty} of ${order.qty} matched, ${
                order.qty - order.matchedQty
              } pending`}
              description="The matched shares are already earning a fee. Choose what to do with the remaining shares."
              primaryAction={
                <button
                  type="button"
                  onClick={() =>
                    dispatchOrderAction(order.id, { type: "MATCH" })
                  }
                  className="btn-primary"
                >
                  Keep pending
                </button>
              }
              secondaryAction={
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchOrderAction(order.id, {
                        type: "CANCEL_REMAINDER",
                      })
                    }
                    className="btn-secondary"
                  >
                    Cancel remainder
                  </button>
                  <button
                    type="button"
                    onClick={handleLowerFeeAndRetry}
                    className="btn-secondary"
                  >
                    Lower fee for remainder
                  </button>
                </div>
              }
            />

            {/* Square two-segment quantity strip */}
            <div className="bg-surface brutal-card p-5">
              <div className="flex justify-between text-small font-mono mb-2">
                <span>Matched: {order.matchedQty} shares ({matchedPct}%)</span>
                <span>Pending: {order.qty - order.matchedQty} shares</span>
              </div>
              <div className="w-full h-5 bg-ground border-2 border-text flex">
                <div
                  className="bg-status-ok h-full"
                  style={{ width: `${matchedPct}%` }}
                />
                <div
                  className="bg-status-warn-tint h-full"
                  style={{ width: `${100 - matchedPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Matched / Active */}
        {(order.status === "Matched" || order.status === "Active") && (
          <StatusBanner
            tone="ok"
            statusLabel={order.status}
            title={`Your ${order.qty} ${order.symbol} shares are ${
              order.status === "Active" ? "actively earning" : "matched"
            }`}
            description={`Scheduled return date: ${order.returnDate}. Earned to date: ${formatINR(
              order.earnedToDate
            )} (illustrative).`}
            primaryAction={
              <Link to="/slbm/my-lending" className="btn-primary">
                <span>Go to My Lending</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            }
          />
        )}

        {order.status === "Cancelled" && (
          <StatusBanner
            tone="info"
            statusLabel="Cancelled"
            title="Order cancelled"
            description="No shares are locked. You can place a new lending order anytime."
            primaryAction={
              <Link to="/slbm" className="btn-primary">
                Back to SLBM
              </Link>
            }
          />
        )}

        {/* Inline fee modifier */}
        {editingFee && (
          <div className="bg-surface brutal-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="modify-fee-input"
                className="block text-small font-medium"
              >
                New annualised fee (% p.a.)
              </label>
              <span className="text-small font-mono text-text-2">
                Est. earnings: <strong>{modifiedFeeEst.formattedRange}</strong> (not guaranteed)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                id="modify-fee-input"
                type="number"
                step="0.1"
                min="0.1"
                max="25"
                value={newFeeInput}
                onChange={(e) => setNewFeeInput(e.target.value)}
                className="min-h-[44px] px-3 bg-ground border-2 border-text font-mono text-base w-36"
              />
              <button
                type="button"
                onClick={handleSaveModifiedFee}
                className="btn-primary"
              >
                Save fee
              </button>
              <button
                type="button"
                onClick={() => setEditingFee(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Skeleton loader for 1.5s Submitted / Checking states */}
        {(order.status === "Submitted" || order.status === "Checking") && (
          <div
            className="bg-surface brutal-card p-6 space-y-3"
            aria-label="Loading order confirmation"
          >
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 bg-accent border border-text animate-square-pulse inline-block" />
              <span className="text-small font-mono text-text-2">
                Syncing with exchange SLBM order book…
              </span>
            </div>
            <div className="h-4 w-2/3 bg-ground border border-text animate-square-pulse" />
            <div className="h-4 w-1/2 bg-ground border border-text animate-square-pulse" />
          </div>
        )}

        {/* 2-column balanced layout at 1440px */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Vertical Timeline */}
          <div className="lg:col-span-7 bg-surface brutal-card p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="text-h2">Order timeline</h2>
              {order.status === "Pending" && (
                <div className="flex items-center gap-2 text-small font-mono px-2.5 py-1 bg-ground-alt border-2 border-text shadow-[2px_2px_0_0_#04080F]">
                  <span
                    className="w-2.5 h-2.5 bg-accent border border-text animate-square-pulse inline-block"
                    aria-hidden="true"
                  />
                  <span>Searching for borrower · {mins}:{secs}</span>
                </div>
              )}
            </div>
            <StatusTimeline
              status={order.status}
              matchedQty={order.matchedQty}
              totalQty={order.qty}
              statusHistory={order.statusHistory}
            />
          </div>

          {/* Right: Order Details + What happens next */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface brutal-card p-6 space-y-3 font-mono text-small">
              <div className="flex items-center justify-between">
                <span className="text-small uppercase tracking-wider text-text-3 font-sans">
                  Order snapshot
                </span>
                <IllustrativeTag />
              </div>
              <div className="flex justify-between">
                <span className="text-text-2">Stock</span>
                <span className="font-medium">{order.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-2">Quantity</span>
                <span className="font-medium">{order.qty} shares</span>
              </div>
              {order.status === "PartiallyMatched" && (
                <div className="flex justify-between">
                  <span className="text-text-2">Matched / Pending</span>
                  <span className="font-medium">
                    {order.matchedQty} matched · {order.qty - order.matchedQty} pending
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-text-2">Est. earnings</span>
                <span className="font-medium">{orderEst.formattedRange}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-2">Return date</span>
                <span className="font-medium">{order.returnDate}</span>
              </div>
            </div>

            <div className="bg-ground-alt brutal-card p-6">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 shrink-0 mt-0.5 text-text" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="text-h2">What happens next</h2>
                  <p className="text-base text-text-2">
                    {order.status === "Pending"
                      ? "Your offer stays in the SLBM order book until a borrower matches. If unmatched at the end of the session, your shares remain completely free in your demat account."
                      : order.status === "Active" || order.status === "Matched"
                      ? "Your shares are locked until maturity and accrue the lending fee daily. You can track earnings or request an early recall from My Lending."
                      : order.status === "PartiallyMatched"
                      ? `Your ${order.matchedQty} matched shares are already locked and accruing. You can keep the remaining ${order.qty - order.matchedQty} shares pending, lower their fee, or cancel the remainder.`
                      : order.status === "Expired"
                      ? "No shares were locked. Lower your fee to improve borrower match odds, set an alert, or return to Holdings."
                      : order.status === "Rejected"
                      ? "Fix the share quantity using the button above to re-submit with your available unpledged shares."
                      : "Check My Lending for your full history of active, pending, and closed lends."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
