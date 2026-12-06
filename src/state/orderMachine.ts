import { addDays, formatShortDate } from "@/lib/format";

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
  tenureMonths: 1 | 2 | 3;
  tenureDays: number;
  feeMode: "market" | "custom";
  feePct: number;
  price: number;
  feeBandPct: [number, number];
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
  tenureMonths: 1 | 2 | 3;
  tenureDays: number;
  feeMode: "market" | "custom";
  feePct: number;
  feeBandPct: [number, number];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  returnDate: string;
  earnedToDate: number;
  rejectionReason?: string;
  suggestedQty?: number;
  alertSet?: boolean;
  recallRequestedAt?: string;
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
  | { type: "MODIFY_FEE"; feePct: number }
  | { type: "SET_ALERT" }
  | { type: "CANCEL" }
  | { type: "CANCEL_REMAINDER" }
  | { type: "REQUEST_RECALL" }
  | { type: "CLOSE" };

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
  initialStatus: OrderStatus = "Submitted"
): LendOrder {
  const now = new Date();
  const returnDate = formatShortDate(addDays(now, draft.tenureDays));
  const at = nowLabel();

  return {
    id,
    idempotencyKey: draft.idempotencyKey,
    symbol: draft.symbol,
    name: draft.name,
    qty: draft.qty,
    matchedQty: 0,
    price: draft.price,
    tenureMonths: draft.tenureMonths,
    tenureDays: draft.tenureDays,
    feeMode: draft.feeMode,
    feePct: draft.feePct,
    feeBandPct: draft.feeBandPct,
    status: initialStatus,
    createdAt: at,
    updatedAt: at,
    returnDate,
    earnedToDate: 0,
    statusHistory: [
      {
        status: initialStatus,
        at,
        note:
          initialStatus === "Checking"
            ? "Connection timed out; checking order status."
            : "Order sent to Nubra & exchange SLBM.",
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
      const dailyEst = Math.round(
        (order.qty * order.price * (order.feePct / 100)) / 365
      );
      return {
        ...order,
        status: "Matched",
        matchedQty: order.qty,
        earnedToDate: Math.max(order.earnedToDate, dailyEst),
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Matched",
            at,
            note: `All ${order.qty} shares matched with a borrower.`,
          },
        ],
      };
    }

    case "PARTIAL_MATCH": {
      if (order.status !== "Pending") return order;
      const matched = Math.min(order.qty, Math.max(1, action.matchedQty));
      const dailyEst = Math.round(
        (matched * order.price * (order.feePct / 100)) / 365
      );
      return {
        ...order,
        status: "PartiallyMatched",
        matchedQty: matched,
        earnedToDate: Math.max(order.earnedToDate, dailyEst),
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
            note: "No borrower matched within the current window.",
          },
        ],
      };

    case "ACTIVATE":
      if (order.status !== "Matched") return order;
      return {
        ...order,
        status: "Active",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Active",
            at,
            note: "Shares locked in SLBM; lending fee accruing.",
          },
        ],
      };

    case "MODIFY_FEE": {
      const nextStatus: OrderStatus =
        order.status === "Expired" ? "Pending" : order.status;
      return {
        ...order,
        feeMode: "custom",
        feePct: action.feePct,
        status: nextStatus,
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: nextStatus,
            at,
            note: `Fee updated to ${action.feePct.toFixed(1)}% p.a.`,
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
          { status: "Cancelled", at, note: "Cancelled by user." },
        ],
      };

    case "CANCEL_REMAINDER": {
      if (order.status !== "PartiallyMatched") return order;
      return {
        ...order,
        qty: order.matchedQty,
        status: "Active",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Active",
            at,
            note: `Remainder cancelled; ${order.matchedQty} shares active.`,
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
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          {
            status: "Recalled",
            at,
            note: "Early recall requested. Expected return in T+2 settlement days (illustrative).",
          },
        ],
      };

    case "CLOSE":
      return {
        ...order,
        status: "Closed",
        updatedAt: at,
        statusHistory: [
          ...order.statusHistory,
          { status: "Closed", at, note: "Shares returned and fee credited." },
        ],
      };

    default:
      return order;
  }
}
