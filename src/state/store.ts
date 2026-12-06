import { create } from "zustand";
import { Holding, INITIAL_HOLDINGS, TENURE_OPTIONS } from "@/mocks/holdings";
import {
  createOrderFromDraft,
  LendOrder,
  OrderAction,
  OrderDraft,
  transitionOrder,
} from "./orderMachine";
import { getSeriesFeeBand, getSeriesMarketFee } from "@/lib/estimate";
import { subscribeEvents, track, TrackedEvent } from "@/lib/track";

export type DemoScenario =
  | "happy"
  | "f1_rejected"
  | "f2_expired"
  | "f3_partial"
  | "f7_timeout";

const SEED_ORDERS: LendOrder[] = [
  {
    id: "SLBM-9041",
    idempotencyKey: "seed-closed-infy",
    symbol: "INFY",
    name: "Infosys Ltd",
    qty: 50,
    matchedQty: 50,
    price: 1840,
    seriesCode: "SLBS-JAN27",
    tenureMonths: 1,
    tenureDays: 28,
    reverseLegDate: "05 Jan 2027",
    feeMode: "market",
    feePerShare: 3,
    feePerShareBand: [2.4, 3.6],
    status: "Closed",
    createdAt: "08 Dec 2026",
    updatedAt: "05 Jan 2027",
    returnDate: "05 Jan 2027",
    elapsedDays: 28,
    earnedToDate: 150,
    lenderType: "first_time",
    statusHistory: [
      { status: "Submitted", at: "08 Dec 2026" },
      { status: "Pending", at: "08 Dec 2026" },
      { status: "Matched", at: "08 Dec 2026" },
      { status: "Active", at: "08 Dec 2026" },
      {
        status: "Closed",
        at: "05 Jan 2027",
        note: "50 shares returned to demat; ₹150 gross lending fee settled.",
      },
    ],
  },
];

export interface ToastMessage {
  id: string;
  message: string;
  tone: "info" | "ok" | "warn";
}

/**
 * Pure, idempotent share-accounting reconciliation:
 * Derives reservedQty, lentQty, and availableQty directly from the order list
 * so repeated transitions or reloads can never drift or double-count.
 */
export function reconcileHoldingsWithOrders(
  baseHoldings: Holding[],
  orders: LendOrder[]
): { holdings: Holding[]; inconsistentSymbols: string[] } {
  const reservedBySymbol: Record<string, number> = {};
  const lentBySymbol: Record<string, number> = {};

  for (const order of orders) {
    if (
      order.status === "Submitted" ||
      order.status === "Checking" ||
      order.status === "Pending"
    ) {
      reservedBySymbol[order.symbol] =
        (reservedBySymbol[order.symbol] || 0) + order.qty;
    } else if (order.status === "PartiallyMatched") {
      const matched = Math.min(order.qty, Math.max(0, order.matchedQty));
      const remaining = Math.max(0, order.qty - matched);
      lentBySymbol[order.symbol] = (lentBySymbol[order.symbol] || 0) + matched;
      reservedBySymbol[order.symbol] =
        (reservedBySymbol[order.symbol] || 0) + remaining;
    } else if (
      order.status === "Matched" ||
      order.status === "Active" ||
      order.status === "Recalled"
    ) {
      const activeQty = order.matchedQty > 0 ? order.matchedQty : order.qty;
      lentBySymbol[order.symbol] = (lentBySymbol[order.symbol] || 0) + activeQty;
    }
  }

  const inconsistentSymbols: string[] = [];
  const holdings = baseHoldings.map((h) => {
    const reservedQty = reservedBySymbol[h.symbol] || 0;
    const lentQty = lentBySymbol[h.symbol] || 0;
    const used = h.pledgedQty + reservedQty + lentQty;
    if (used > h.totalQty) {
      inconsistentSymbols.push(h.symbol);
    }
    const availableQty = Math.max(0, h.totalQty - used);
    return {
      ...h,
      reservedQty,
      lentQty,
      availableQty,
    };
  });

  return { holdings, inconsistentSymbols };
}

interface SlbmStore {
  holdings: Holding[];
  orders: LendOrder[];
  draft: OrderDraft | null;
  demoOpen: boolean;
  demoScenario: DemoScenario;
  demoNoEligible: boolean;
  demoUnavailableSymbol: string | null;
  events: TrackedEvent[];
  toasts: ToastMessage[];
  activeTimers: Record<string, number[]>;

  // Actions
  setDemoOpen: (open: boolean) => void;
  setDemoScenario: (scenario: DemoScenario) => void;
  setDemoNoEligible: (val: boolean) => void;
  setDemoUnavailableSymbol: (symbol: string | null) => void;
  refreshHoldings: () => void;

  startDraft: (
    symbol: string,
    prefillQty?: number,
    seriesCode?: string
  ) => OrderDraft | null;
  updateDraft: (patch: Partial<OrderDraft>) => void;
  regenerateIdempotencyKey: () => void;

  placeOrder: () => { order: LendOrder; duplicate: boolean } | null;
  dispatchOrderAction: (orderId: string, action: OrderAction) => void;
  scheduleLifecycle: (
    orderId: string,
    forceHappy?: boolean,
    mode?: "initial" | "remainder"
  ) => void;
  scheduleRecallSettlement: (orderId: string) => void;
  addEvent: (event: TrackedEvent) => void;
  clearEvents: () => void;
  addToast: (message: string, tone?: "info" | "ok" | "warn") => void;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
  resetAll: () => void;
}

const SESSION_STORAGE_KEY = "nubra-slbm-session-v2";

interface PersistedSession {
  orders?: LendOrder[];
  draft?: OrderDraft | null;
}

function loadSession(): PersistedSession {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return {};
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedSession;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : undefined,
      draft: parsed.draft !== undefined ? parsed.draft : undefined,
    };
  } catch {
    return {};
  }
}

function saveSession(orders: LendOrder[], draft: OrderDraft | null) {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ orders, draft })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearSession() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

const initialSession = loadSession();
const initialOrders = initialSession.orders ?? SEED_ORDERS;
const initialReconciled = reconcileHoldingsWithOrders(
  INITIAL_HOLDINGS,
  initialOrders
);

export const useSlbmStore = create<SlbmStore>((set, get) => ({
  holdings: initialReconciled.holdings,
  orders: initialOrders,
  draft: initialSession.draft ?? null,
  demoOpen: false,
  demoScenario: "happy",
  demoNoEligible: false,
  demoUnavailableSymbol: null,
  events: [],
  toasts: [],
  activeTimers: {},

  setDemoOpen: (open) => set({ demoOpen: open }),
  setDemoScenario: (scenario) => set({ demoScenario: scenario }),
  setDemoNoEligible: (val) => set({ demoNoEligible: val }),
  setDemoUnavailableSymbol: (symbol) => set({ demoUnavailableSymbol: symbol }),

  refreshHoldings: () =>
    set((state) => {
      const { holdings } = reconcileHoldingsWithOrders(
        INITIAL_HOLDINGS,
        state.orders
      );
      return {
        demoUnavailableSymbol: null,
        holdings,
      };
    }),

  startDraft: (symbol, prefillQty, seriesCode) => {
    const holding = get().holdings.find(
      (h) => h.symbol.toLowerCase() === symbol.toLowerCase()
    );
    if (!holding || !holding.eligible) return null;

    const chosenSeries =
      TENURE_OPTIONS.find(
        (t) =>
          t.code.toLowerCase() === seriesCode?.toLowerCase() ||
          String(t.months) === seriesCode
      ) ?? TENURE_OPTIONS[2]; // Mar 2027 recommended default

    const isF1PledgedDemo =
      get().demoScenario === "f1_rejected" &&
      holding.pledgedQty > 0 &&
      prefillQty === undefined;
    const rawQty =
      prefillQty !== undefined
        ? prefillQty
        : isF1PledgedDemo
        ? holding.totalQty
        : holding.availableQty > 0
        ? holding.availableQty
        : 0;
    const maxAllowed = isF1PledgedDemo
      ? holding.totalQty
      : holding.availableQty;
    const clampedQty = Math.max(0, Math.min(maxAllowed, rawQty));
    const seriesBand = getSeriesFeeBand(
      holding.feePerShareBand,
      chosenSeries.feeScale
    );
    const seriesMarketFee = getSeriesMarketFee(
      holding.marketFeePerShare,
      chosenSeries.feeScale
    );

    const draft: OrderDraft = {
      symbol: holding.symbol,
      name: holding.name,
      qty: clampedQty,
      seriesCode: chosenSeries.code,
      tenureMonths: chosenSeries.months,
      tenureDays: chosenSeries.daysToExpiry,
      reverseLegDate: chosenSeries.reverseLegDate,
      feeMode: "market",
      feePerShare: seriesMarketFee,
      price: holding.price,
      feePerShareBand: seriesBand,
      lotSize: holding.lotSize,
      idempotencyKey: `idem-${holding.symbol}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
    };

    set({ draft });
    return draft;
  },

  updateDraft: (patch) =>
    set((state) => ({
      draft: state.draft ? { ...state.draft, ...patch } : null,
    })),

  regenerateIdempotencyKey: () =>
    set((state) => ({
      draft: state.draft
        ? {
            ...state.draft,
            idempotencyKey: `idem-${state.draft.symbol}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
          }
        : null,
    })),

  placeOrder: () => {
    const { draft, orders, demoScenario, holdings } = get();
    if (!draft) return null;

    // Idempotency check: double-tapping Place Order never creates a second order
    const existing = orders.find(
      (o) => o.idempotencyKey === draft.idempotencyKey
    );
    if (existing) {
      track("slbm_duplicate_blocked", {
        orderId: existing.id,
        idempotencyKey: draft.idempotencyKey,
      });
      return { order: existing, duplicate: true };
    }

    const holding = holdings.find((h) => h.symbol === draft.symbol);
    const available = holding ? holding.availableQty : 0;
    if (draft.qty <= 0 || draft.feePerShare <= 0) {
      return null;
    }
    if (demoScenario !== "f1_rejected" && draft.qty > available) {
      track("slbm_balance_inconsistency", {
        symbol: draft.symbol,
        requestedQty: draft.qty,
        availableQty: available,
      });
      get().addToast(
        `Only ${available} available shares left for ${draft.symbol}.`,
        "warn"
      );
      return null;
    }

    const hasPriorSettledLend = orders.some((o) =>
      ["Active", "Closed", "Recalled"].includes(o.status)
    );
    const lenderType = hasPriorSettledLend ? "repeat" : "first_time";

    const id = `SLBM-${Math.floor(1000 + Math.random() * 9000)}`;
    const initialStatus =
      demoScenario === "f7_timeout" ? "Checking" : "Submitted";
    const newOrder = createOrderFromDraft(
      draft,
      id,
      initialStatus,
      lenderType
    );

    const nextOrders = [newOrder, ...orders];
    const { holdings: reconciled, inconsistentSymbols } =
      reconcileHoldingsWithOrders(INITIAL_HOLDINGS, nextOrders);

    if (inconsistentSymbols.length > 0 && demoScenario !== "f1_rejected") {
      track("slbm_balance_inconsistency", { symbols: inconsistentSymbols });
    }

    set({
      orders: nextOrders,
      holdings: reconciled,
      toasts: [],
    });

    track("slbm_order_placed", {
      orderId: id,
      symbol: draft.symbol,
      qty: draft.qty,
      seriesCode: draft.seriesCode,
      feePerShare: draft.feePerShare,
      lenderType,
      scenario: demoScenario,
    });

    get().scheduleLifecycle(id);
    return { order: newOrder, duplicate: false };
  },

  dispatchOrderAction: (orderId, action) => {
    set((state) => {
      const nextOrders = state.orders.map((o) =>
        o.id === orderId ? transitionOrder(o, action) : o
      );
      const { holdings, inconsistentSymbols } = reconcileHoldingsWithOrders(
        INITIAL_HOLDINGS,
        nextOrders
      );
      if (inconsistentSymbols.length > 0 && state.demoScenario !== "f1_rejected") {
        track("slbm_balance_inconsistency", { symbols: inconsistentSymbols });
      }
      return { orders: nextOrders, holdings };
    });

    if (action.type === "MATCH") {
      track("slbm_order_matched", { orderId, partial: false });
    } else if (action.type === "PARTIAL_MATCH") {
      track("slbm_order_matched", {
        orderId,
        partial: true,
        matchedQty: action.matchedQty,
      });
    } else if (action.type === "ACTIVATE") {
      const ord = get().orders.find((o) => o.id === orderId);
      track("slbm_first_leg_settled", {
        orderId,
        symbol: ord?.symbol,
        lenderType: ord?.lenderType ?? "first_time",
      });
    } else if (action.type === "REJECT") {
      track("slbm_order_rejected", { orderId, reason: action.reason });
    } else if (action.type === "EXPIRE") {
      track("slbm_order_expired", { orderId });
    } else if (action.type === "REQUEST_RECALL") {
      track("slbm_recall_requested", {
        orderId,
        reason: action.reason ?? "liquidity_need",
      });
      if (action.reason === "misunderstanding") {
        track("slbm_complaint_flagged", {
          orderId,
          category: "recall_misunderstanding",
        });
      }
      get().addToast(
        "Recall submitted — processing via clearing corporation.",
        "warn"
      );
      get().scheduleRecallSettlement(orderId);
    } else if (action.type === "CLOSE") {
      track("slbm_recall_settled", { orderId });
      get().addToast(
        "Settlement complete — shares returned to your demat.",
        "ok"
      );
    } else if (action.type === "CANCEL") {
      get().addToast("Order cancelled. Reserved shares released.", "info");
    } else if (action.type === "CANCEL_REMAINDER") {
      get().addToast(
        "Unmatched remainder cancelled; matched shares remain active.",
        "info"
      );
    } else if (action.type === "MODIFY_FEE") {
      get().addToast(
        `Fee updated to ₹${action.feePerShare.toFixed(1)}/share.`,
        "ok"
      );
    } else if (action.type === "SET_ALERT") {
      get().addToast(
        "Alert set — we will notify you if borrower demand rises.",
        "info"
      );
    }
  },

  scheduleLifecycle: (orderId, forceHappy = false, mode = "initial") => {
    const { activeTimers } = get();
    if (activeTimers[orderId]) {
      activeTimers[orderId].forEach((t) => window.clearTimeout(t));
    }

    const timers: number[] = [];

    if (mode === "remainder") {
      const tRem = window.setTimeout(() => {
        const latest = get().orders.find((o) => o.id === orderId);
        if (!latest || latest.status !== "PartiallyMatched") return;
        get().dispatchOrderAction(orderId, { type: "MATCH" });
        const tAct = window.setTimeout(() => {
          const matchedOrder = get().orders.find((o) => o.id === orderId);
          if (matchedOrder && matchedOrder.status === "Matched") {
            get().dispatchOrderAction(orderId, { type: "ACTIVATE" });
          }
        }, 900);
        timers.push(tAct);
      }, 2200);
      timers.push(tRem);
      set((state) => ({
        activeTimers: { ...state.activeTimers, [orderId]: timers },
      }));
      return;
    }

    const t1 = window.setTimeout(() => {
      const current = get().orders.find((o) => o.id === orderId);
      if (!current) return;
      if (current.status === "Cancelled" || current.status === "Closed") return;

      const holding = INITIAL_HOLDINGS.find((h) => h.symbol === current.symbol);
      const otherUsed = get()
        .orders.filter(
          (o) =>
            o.id !== orderId &&
            o.symbol === current.symbol &&
            ["Submitted", "Checking", "Pending", "PartiallyMatched", "Matched", "Active", "Recalled"].includes(
              o.status
            )
        )
        .reduce((acc, o) => acc + (o.status === "PartiallyMatched" ? o.qty : o.matchedQty || o.qty), 0);

      const freeBeforeOrder = holding
        ? Math.max(0, holding.totalQty - holding.pledgedQty - otherUsed)
        : current.qty;
      const scenario = forceHappy ? "happy" : get().demoScenario;

      if (scenario === "f1_rejected" || current.qty > freeBeforeOrder) {
        const pledged = holding?.pledgedQty || 12;
        const total = holding?.totalQty || 100;
        get().dispatchOrderAction(orderId, {
          type: "REJECT",
          reason: `${pledged} of your ${total} shares are pledged`,
          suggestedQty: freeBeforeOrder,
        });
        return;
      }

      get().dispatchOrderAction(orderId, { type: "ACCEPT" });

      const t2 = window.setTimeout(() => {
        const latest = get().orders.find((o) => o.id === orderId);
        if (!latest || latest.status !== "Pending") return;
        const activeScenario = forceHappy ? "happy" : get().demoScenario;

        if (activeScenario === "f2_expired") {
          get().dispatchOrderAction(orderId, { type: "EXPIRE" });
        } else if (activeScenario === "f3_partial") {
          const matchedQty =
            latest.qty >= 100
              ? Math.round(latest.qty * 0.6)
              : Math.max(1, Math.floor(latest.qty * 0.6));
          get().dispatchOrderAction(orderId, {
            type: "PARTIAL_MATCH",
            matchedQty,
          });
        } else {
          get().dispatchOrderAction(orderId, { type: "MATCH" });
          const t3 = window.setTimeout(() => {
            const matchedOrder = get().orders.find((o) => o.id === orderId);
            if (matchedOrder && matchedOrder.status === "Matched") {
              get().dispatchOrderAction(orderId, { type: "ACTIVATE" });
            }
          }, 900);
          timers.push(t3);
        }
      }, 4000);

      timers.push(t2);
    }, 1500);

    timers.push(t1);
    set((state) => ({
      activeTimers: { ...state.activeTimers, [orderId]: timers },
    }));
  },

  scheduleRecallSettlement: (orderId) => {
    const { activeTimers } = get();
    if (activeTimers[orderId]) {
      activeTimers[orderId].forEach((t) => window.clearTimeout(t));
    }
    const tSettle = window.setTimeout(() => {
      const latest = get().orders.find((o) => o.id === orderId);
      if (!latest || latest.status !== "Recalled") return;
      get().dispatchOrderAction(orderId, {
        type: "CLOSE",
        note: "Early recall settled (simulated); shares returned to demat & accrued fee credited.",
      });
    }, 4500);

    set((state) => ({
      activeTimers: { ...state.activeTimers, [orderId]: [tSettle] },
    }));
  },

  addEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events].slice(0, 100),
    })),

  clearEvents: () => set({ events: [] }),

  addToast: (message, tone = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts, { id, message, tone }].slice(-3),
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  clearToasts: () => set({ toasts: [] }),

  resetAll: () => {
    const { activeTimers } = get();
    Object.values(activeTimers)
      .flat()
      .forEach((t) => window.clearTimeout(t));
    clearSession();
    const { holdings } = reconcileHoldingsWithOrders(
      INITIAL_HOLDINGS,
      SEED_ORDERS
    );
    set({
      holdings,
      orders: SEED_ORDERS,
      draft: null,
      demoScenario: "happy",
      demoNoEligible: false,
      demoUnavailableSymbol: null,
      events: [],
      toasts: [],
      activeTimers: {},
    });
  },
}));

// Persist orders and draft to sessionStorage safely
useSlbmStore.subscribe((state, prevState) => {
  if (state.orders !== prevState.orders || state.draft !== prevState.draft) {
    saveSession(state.orders, state.draft);
  }
});

// Wire up analytics subscription once
subscribeEvents((ev) => {
  useSlbmStore.getState().addEvent(ev);
});
