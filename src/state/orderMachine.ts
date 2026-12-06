export type OrderStatus =
  | "Draft"
  | "Submitted"
  | "Checking"
  | "Pending"
  | "Matched"
  | "PartiallyMatched"
  | "Rejected"
  | "Expired"
  | "Active"
  | "Closed"
  | "Cancelled"
  | "Recalled";

export interface OrderDraft {
  symbol: string;
  name: string;
  qty: number;
  seriesCode: "SLBS-JAN27" | "SLBS-FEB27" | "SLBS-MAR27";
  tenureMonths: 1 | 2 | 3;
  tenureDays: number;
  reverseLegDate: string;
  feeMode: "market" | "custom";
  feePerShare: number;
  price: number;
  feePerShareBand: [number, number];
  lotSize: number;
  idempotencyKey: string;
}

export interface LendOrder {
  id: string;
  idempotencyKey: string;
  symbol: string;
  name: string;
  qty: number;
  matchedQty: number;
  price: number;
  seriesCode: "SLBS-JAN27" | "SLBS-FEB27" | "SLBS-MAR27";
  tenureMonths: 1 | 2 | 3;
  tenureDays: number;
  reverseLegDate: string;
  feeMode: "market" | "custom";
  feePerShare: number;
  feePerShareBand: [number, number];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  returnDate: string;
  elapsedDays: number;
  earnedToDate: number;
  lenderType: "first_time" | "repeat";
  rejectionReason?: string;
  suggestedQty?: number;
  alertSet?: boolean;
  recallRequestedAt?: string;
  recallReason?: "liquidity_need" | "misunderstanding";
  statusHistory: Array<{
    status: OrderStatus;
    at: string;
    note?: string;
  }>;
}

export type OrderAction =
  | { type: "TIMEOUT_CHECK" }
  | { type: "ACCEPT" }
  | { type: "REJECT"; reason: string; suggestedQty?: number }
  | { type: "MATCH" }
  | { type: "PARTIAL_MATCH"; matchedQty: number }
  | { type: "EXPIRE" }
  | { type: "ACTIVATE" }
  | { type: "MODIFY_FEE"; feePerShare: number }
  | { type: "SET_ALERT" }
  | { type: "CANCEL" }
  | { type: "CANCEL_REMAINDER" }
  | { type: "REQUEST_RECALL"; reason?: "liquidity_need" | "misunderstanding" }
  | { type: "CLOSE"; note?: string };

function nowLabel(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function createOrderFromDraft(
  draft: OrderDraft,
  id: string,
  initialStatus: OrderStatus = "Submitted",
  lenderType: "first_time" | "repeat" = "first_time"
): LendOrder {
  const at = nowLabel();

  return {
    id,
    idempotencyKey: draft.idempotencyKey,
    symbol: draft.symbol,
    name: draft.name,
    qty: draft.qty,
    matchedQty: 0,
    price: draft.price,
    seriesCode: draft.seriesCode,
    tenureMonths: draft.tenureMonths,
    tenureDays: draft.tenureDays,
    reverseLegDate: draft.reverseLegDate,
    feeMode: draft.feeMode,
    feePerShare: draft.feePerShare,
    feePerShareBand: draft.feePerShareBand,
    status: initialStatus,
    createdAt: at,
    updatedAt: at,
    returnDate: draft.reverseLegDate,
    elapsedDays: 0,
    earnedToDate: 0,
    lenderType,
    statusHistory: [
      {
        status: initialStatus,
        at,
        note:
          initialStatus === "Checking"
            ? "Connection timed out; checking order status."
            : `Order sent to Nubra & exchange SLBS (${draft.seriesCode}).`,
      },
    ],
  };
}

export function transitionOrder(
  order: LendOrder,
  action: OrderAction
): LendOrder {
  const at = nowLabel();

  switch (action.type) {
    case "TIMEOUT_CHECK":
      if (order.status === "Checking") return order;
      return {
        ...order,
        status: "Checking",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          { status: "Checking", at, note: "Checking if order went through." },
        ],
      };

    case "ACCEPT":
      if (
        order.status !== "Submitted" &&
        order.status !== "Checking" &&
        order.status !== "Expired"
      ) {
        return order;
      }
      return {
        ...order,
        status: "Pending",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          { status: "Pending", at, note: "Accepted. Awaiting borrower match." },
        ],
      };

    case "REJECT":
      if (order.status !== "Submitted" && order.status !== "Checking") {
        return order;
      }
      return {
        ...order,
        status: "Rejected",
        rejectionReason: action.reason,
        suggestedQty: action.suggestedQty,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          { status: "Rejected", at, note: action.reason },
        ],
      };

    case "MATCH": {
      if (
        order.status !== "Pending" &&
        order.status !== "PartiallyMatched"
      ) {
        return order;
      }
      const simulatedElapsed = Math.max(order.elapsedDays, 1);
      const grossTotal = order.qty * order.feePerShare;
      const accrued = Math.max(
        order.earnedToDate,
        Math.round(grossTotal * (simulatedElapsed / Math.max(1, order.tenureDays)))
      );
      return {
        ...order,
        status: "Matched",
        matchedQty: order.qty,
        elapsedDays: simulatedElapsed,
        earnedToDate: accrued,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Matched",
            at,
            note: `All ${order.qty} shares matched; first-leg settlement queued.`,
          },
        ],
      };
    }

    case "PARTIAL_MATCH": {
      if (order.status !== "Pending") return order;
      const matched = Math.min(order.qty, Math.max(1, action.matchedQty));
      const simulatedElapsed = Math.max(order.elapsedDays, 1);
      const accrued = Math.max(
        order.earnedToDate,
        Math.round(
          matched * order.feePerShare * (simulatedElapsed / Math.max(1, order.tenureDays))
        )
      );
      return {
        ...order,
        status: "PartiallyMatched",
        matchedQty: matched,
        elapsedDays: simulatedElapsed,
        earnedToDate: accrued,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "PartiallyMatched",
            at,
            note: `${matched} of ${order.qty} shares matched; ${order.qty - matched} pending.`,
          },
        ],
      };
    }

    case "EXPIRE":
      if (order.status !== "Pending") return order;
      return {
        ...order,
        status: "Expired",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Expired",
            at,
            note: "No borrower matched within the session window.",
          },
        ],
      };

    case "ACTIVATE": {
      if (order.status !== "Matched") return order;
      const elapsed = Math.min(order.tenureDays, Math.max(order.elapsedDays, 12));
      const grossTotal = (order.matchedQty || order.qty) * order.feePerShare;
      const accrued = Math.max(
        order.earnedToDate,
        Math.round(grossTotal * (elapsed / Math.max(1, order.tenureDays)))
      );
      return {
        ...order,
        status: "Active",
        elapsedDays: elapsed,
        earnedToDate: accrued,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Active",
            at,
            note: "First-leg settlement completed; shares lent & accruing.",
          },
        ],
      };
    }

    case "MODIFY_FEE": {
      const nextStatus: OrderStatus =
        order.status === "Expired" ? "Pending" : order.status;
      return {
        ...order,
        feeMode: "custom",
        feePerShare: action.feePerShare,
        status: nextStatus,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: nextStatus,
            at,
            note: `Fee updated to ₹${action.feePerShare.toFixed(1)}/share.`,
          },
        ],
      };
    }

    case "SET_ALERT":
      return {
        ...order,
        alertSet: true,
        updatedAt: at,
      };

    case "CANCEL":
      if (
        order.status !== "Pending" &&
        order.status !== "Expired" &&
        order.status !== "Submitted"
      ) {
        return order;
      }
      return {
        ...order,
        status: "Cancelled",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          { status: "Cancelled", at, note: "Cancelled by user; reserved shares released." },
        ],
      };

    case "CANCEL_REMAINDER": {
      if (order.status !== "PartiallyMatched") return order;
      const elapsed = Math.min(order.tenureDays, Math.max(order.elapsedDays, 12));
      const accrued = Math.max(
        order.earnedToDate,
        Math.round(
          order.matchedQty *
            order.feePerShare *
            (elapsed / Math.max(1, order.tenureDays))
        )
      );
      return {
        ...order,
        qty: order.matchedQty,
        status: "Active",
        elapsedDays: elapsed,
        earnedToDate: accrued,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Active",
            at,
            note: `Unmatched remainder cancelled; ${order.matchedQty} shares active.`,
          },
        ],
      };
    }

    case "REQUEST_RECALL":
      if (order.status !== "Active" && order.status !== "Matched") {
        return order;
      }
      return {
        ...order,
        status: "Recalled",
        recallRequestedAt: at,
        recallReason: action.reason ?? "liquidity_need",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Recalled",
            at,
            note: "Recall submitted; processing via clearing corporation (timeline subject to exchange rules).",
          },
        ],
      };

    case "CLOSE":
      if (order.status === "Closed") return order;
      return {
        ...order,
        status: "Closed",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Closed",
            at,
            note:
              action.note ??
              "Reverse-leg settled; shares returned to demat and net fee credited.",
          },
        ],
      };

    default:
      return order;
  }
}
