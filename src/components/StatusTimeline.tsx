import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Check, Clock, X } from "lucide-react";
import { OrderStatus } from "@/state/orderMachine";

interface StatusTimelineProps {
  status: OrderStatus;
  matchedQty?: number;
  totalQty?: number;
  statusHistory?: Array<{ status: OrderStatus; at: string; note?: string }>;
}

interface StepDef {
  key: string;
  label: string;
  detail: string;
}

const STEPS: StepDef[] = [
  {
    key: "Submitted",
    label: "Submitted",
    detail: "Order received by Nubra and sent to exchange SLBS",
  },
  {
    key: "Pending",
    label: "Matching (Pending)",
    detail: "Waiting in SLBS order book for a borrower match",
  },
  {
    key: "Matched",
    label: "Matched & Settling",
    detail: "Borrower matched; first-leg demat block & settlement",
  },
  {
    key: "Active",
    label: "Active Lending",
    detail: "First-leg settled; shares lent & earning lending fee",
  },
];

export function StatusTimeline({
  status,
  matchedQty = 0,
  totalQty = 0,
  statusHistory = [],
}: StatusTimelineProps) {
  const reduceMotion = useReducedMotion();

  const getStepState = (
    stepKey: string
  ): "done" | "current" | "upcoming" | "error" | "warn" => {
    if (status === "Checking") {
      return stepKey === "Submitted" ? "current" : "upcoming";
    }
    if (status === "Rejected") {
      if (stepKey === "Submitted") return "done";
      if (stepKey === "Pending") return "error";
      return "upcoming";
    }
    if (status === "Expired" || status === "Cancelled") {
      if (stepKey === "Submitted") return "done";
      if (stepKey === "Pending") return "warn";
      return "upcoming";
    }
    if (status === "PartiallyMatched") {
      if (stepKey === "Submitted" || stepKey === "Pending") return "done";
      if (stepKey === "Matched") return "warn";
      return "upcoming";
    }
    if (status === "Recalled") {
      if (stepKey === "Active") return "warn";
      return "done";
    }
    if (status === "Closed") {
      return "done";
    }

    const orderIndex = STEPS.findIndex((s) => s.key === status);
    const stepIndex = STEPS.findIndex((s) => s.key === stepKey);
    if (stepIndex < orderIndex) return "done";
    if (stepIndex === orderIndex) return "current";
    return "upcoming";
  };

  return (
    <ol className="space-y-0" aria-label="Order progress timeline">
      {STEPS.map((step, idx) => {
        const state = getStepState(step.key);
        const isLast = idx === STEPS.length - 1;

        let labelText = step.label;
        let detailText = step.detail;
        let historyStatus: OrderStatus = step.key as OrderStatus;

        if (step.key === "Matched" && status === "PartiallyMatched") {
          labelText = `Partially matched (${matchedQty}/${totalQty})`;
          detailText = `${matchedQty} of ${totalQty} shares matched and earning; ${Math.max(
            0,
            totalQty - matchedQty
          )} shares open in the book.`;
          historyStatus = "PartiallyMatched";
        } else if (step.key === "Pending" && status === "Rejected") {
          labelText = "Rejected at validation";
          detailText =
            "Validation failed — free demat shares were below order quantity. No shares locked.";
          historyStatus = "Rejected";
        } else if (step.key === "Pending" && status === "Expired") {
          labelText = "No borrower matched yet";
          detailText =
            "Session window closed with no matching borrower. Reserved shares released.";
          historyStatus = "Expired";
        } else if (step.key === "Pending" && status === "Cancelled") {
          labelText = "Cancelled";
          detailText =
            "Cancelled before matching. Reserved shares released to available balance.";
          historyStatus = "Cancelled";
        } else if (step.key === "Submitted" && status === "Checking") {
          labelText = "Checking order status";
          detailText =
            "Verifying order status via idempotent order key — no duplicate submit.";
          historyStatus = "Checking";
        } else if (step.key === "Active" && status === "Recalled") {
          labelText = "Recall processing";
          detailText =
            "Early recall submitted; awaiting clearing settlement & share return.";
          historyStatus = "Recalled";
        } else if (step.key === "Active" && status === "Closed") {
          labelText = "Closed & Settled";
          detailText =
            "Shares returned to demat and lending fee settled.";
          historyStatus = "Closed";
        } else if (
          (status === "Rejected" || status === "Cancelled" || status === "Expired") &&
          state === "upcoming"
        ) {
          detailText =
            status === "Rejected"
              ? "Not reached — order rejected during pre-trade check."
              : "Not reached — order ended before matching.";
        } else if (status === "Matched" && step.key === "Active") {
          detailText =
            "Next step: Shares become actively lent once first-leg settlement completes.";
        }

        return (
          <li key={step.key} className="flex items-stretch gap-4">
            {/* Square node + vertical connector */}
            <div className="flex flex-col items-center">
              <motion.div
                initial={reduceMotion ? false : { scale: 0.92 }}
                animate={{ scale: 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.15 }}
                className={`w-7 h-7 flex items-center justify-center shrink-0 border-2 ${
                  state === "done"
                    ? "bg-accent border-text text-text"
                    : state === "current"
                    ? "bg-ground-alt border-text text-text"
                    : state === "error"
                    ? "bg-status-error-tint border-status-error text-status-error"
                    : state === "warn"
                    ? "bg-status-warn-tint border-status-warn text-status-warn"
                    : "bg-ground border-hairline text-text-3"
                }`}
              >
                {state === "done" && <Check className="w-4 h-4" aria-hidden="true" />}
                {state === "current" && (
                  <Clock className="w-4 h-4" aria-hidden="true" />
                )}
                {state === "error" && <X className="w-4 h-4" aria-hidden="true" />}
                {state === "warn" && (
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                )}
              </motion.div>
              {!isLast && (
                <div
                  className={`w-0.5 flex-1 min-h-[28px] ${
                    state === "done" ? "bg-text" : "bg-hairline"
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Text */}
            <div className={`pb-6 flex-1 ${isLast ? "pb-0" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display font-semibold text-base text-text">
                    {labelText}
                  </span>
                  {state === "current" && (
                    <span className="text-small px-1.5 py-0.5 bg-surface border border-text text-text font-mono">
                      now
                    </span>
                  )}
                  {(status === "Rejected" ||
                    status === "Cancelled" ||
                    status === "Expired") &&
                    state === "upcoming" && (
                      <span className="text-[12px] px-1.5 py-0.5 bg-ground border border-hairline text-text-3 font-mono">
                        Not reached
                      </span>
                    )}
                </div>
                {(() => {
                  const match = [...statusHistory]
                    .reverse()
                    .find((h) => h.status === historyStatus);
                  return match ? (
                    <span className="text-[13px] font-mono text-text-3">
                      {match.at}
                    </span>
                  ) : null;
                })()}
              </div>
              <p className="text-small text-text-3 mt-0.5">{detailText}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
