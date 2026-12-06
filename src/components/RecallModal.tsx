import { useEffect, useRef, useState } from "react";
import { X, AlertTriangle } from "lucide-react";
import { LendOrder } from "@/state/orderMachine";
import { formatINR } from "@/lib/format";
import { IllustrativeTag } from "./IllustrativeTag";

interface RecallModalProps {
  order: LendOrder;
  onConfirm: (reason: "liquidity_need" | "misunderstanding") => void;
  onClose: () => void;
}

export function RecallModal({ order, onConfirm, onClose }: RecallModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [reason, setReason] = useState<"liquidity_need" | "misunderstanding">(
    "liquidity_need"
  );

  useEffect(() => {
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recall-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-ground w-full sm:max-w-lg p-6 brutal-card-lg"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-status-warn shrink-0" aria-hidden="true" />
            <h2 id="recall-modal-title" className="text-h2">
              Request early recall?
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close recall modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-text bg-surface hover:bg-ground-alt"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-surface p-4 mb-4 space-y-2 text-small font-mono border-2 border-text">
          <div className="flex justify-between">
            <span className="text-text-3">Stock &amp; quantity</span>
            <span className="font-medium">
              {order.symbol} · {order.matchedQty || order.qty} shares
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-3">Series reverse leg</span>
            <span>{order.returnDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-3">Gross earned to date</span>
            <span>{formatINR(order.earnedToDate)}</span>
          </div>
        </div>

        <div className="space-y-3 text-base text-text-2 mb-5">
          <p className="flex items-center gap-2">
            <strong>What happens when you recall:</strong>
            <IllustrativeTag />
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-small">
            <li>
              Recall return timing depends on{" "}
              <strong>exchange &amp; clearing settlement rules</strong> (not
              instant; timeline subject to confirmation).
            </li>
            <li>
              Accrued vs. forfeited lending fees on early recall follow exchange
              SLBS rules and are simulated here.
            </li>
            <li>
              You cannot sell these shares until recall settlement completes and
              shares return to your demat.
            </li>
          </ul>
        </div>

        <div className="mb-5 space-y-2">
          <div className="text-small font-mono font-medium text-text">
            Why are you recalling? (helps us improve)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="flex items-center gap-2 p-2.5 bg-surface border-2 border-text cursor-pointer text-small">
              <input
                type="radio"
                name="recall-reason"
                checked={reason === "liquidity_need"}
                onChange={() => setReason("liquidity_need")}
              />
              <span>Need to sell / liquidity</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 bg-surface border-2 border-text cursor-pointer text-small">
              <input
                type="radio"
                name="recall-reason"
                checked={reason === "misunderstanding"}
                onChange={() => setReason("misunderstanding")}
              />
              <span>Didn&apos;t realise shares lock</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => onConfirm(reason)}
            className="btn-primary flex-1"
          >
            Confirm recall request
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary flex-1"
          >
            Keep lending
          </button>
        </div>
      </div>
    </div>
  );
}
