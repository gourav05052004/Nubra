import { create } from "zustand";
import { Holding, INITIAL_HOLDINGS, TENURE_OPTIONS } from "@/mocks/holdings";
import {
  createOrderFromDraft,
  LendOrder,
  OrderAction,
  OrderDraft,
  transitionOrder,
} from "./orderMachine";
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
    tenureMonths: 1,
    tenureDays: 30,
    feeMode: "market",
    feePct: 1.5,
    feeBandPct: [1.2, 1.8],
    status: "Closed",
    createdAt: "04 Nov 2026",
    updatedAt: "04 Dec 2026",
    returnDate: "04 Dec 2026",
    earnedToDate: 113,
    statusHistory: [
      { status: "Submitted", at: "04 Nov 2026" },
      { status: "Pending", at: "04 Nov 2026" },
      { status: "Matched", at: "04 Nov 2026" },
      { status: "Active", at: "04 Nov 2026" },
      { status: "Closed", at: "04 Dec 2026", note: "50 shares returned; ₹113 credited." },
    ],
  },
];

export interface ToastMessage {
  id: string;
  message: string;
  tone: "info" | "ok" | "warn";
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

  startDraft: (symbol: string, prefillQty?: number) => OrderDraft | null;
  updateDraft: (patch: Partial<OrderDraft>) => void;
  regenerateIdempotencyKey: () => void;

  placeOrder: () => { order: LendOrder; duplicate: boolean } | null;
  dispatchOrderAction: (orderId: string, action: OrderAction) => void;
  scheduleLifecycle: (orderId: string, forceHappy?: boolean) => void;
  addEvent: (event: TrackedEvent) => void;
  clearEvents: () => void;
  addToast: (message: string, tone?: "info" | "ok" | "warn") => void;
  dismissToast: (id: string) => void;
  resetAll: () => void;
}

const SESSION_STORAGE_KEY = "nubra-slbm-session";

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

export const useSlbmStore = create<SlbmStore>((set, get) => ({
  holdings: INITIAL_HOLDINGS,
  orders: initialSession.orders ?? SEED_ORDERS,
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
    set({
      demoUnavailableSymbol: null,
      holdings: INITIAL_HOLDINGS.map((h) => ({ ...h })),
    }),

  startDraft: (symbol, prefillQty) => {
    const holding = get().holdings.find(
      (h) => h.symbol.toLowerCase() === symbol.toLowerCase()
    );
    if (!holding || !holding.eligible) return null;

    const freeQty = Math.max(0, holding.totalQty - holding.pledgedQty);
    const defaultTenure = TENURE_OPTIONS[2]; // 3 months recommended
    const rawQty =
      prefillQty !== undefined
        ? prefillQty
        : freeQty > 0
        ? freeQty
        : holding.lotSize;
    const roundedQty =
      Math.max(
        holding.lotSize,
        Math.floor(rawQty / holding.lotSize) * holding.lotSize
      ) || holding.lotSize;

    const draft: OrderDraft = {
      symbol: holding.symbol,
      name: holding.name,
      qty: roundedQty,
      tenureMonths: defaultTenure.months,
      tenureDays: defaultTenure.days,
      feeMode: "market",
      feePct: holding.marketFeePct,
      price: holding.price,
      feeBandPct: holding.feeBandPct,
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
    const { draft, orders, demoScenario } = get();
    if (!draft) return null;

    // Idempotency check: double-tapping Place Order never creates a second order
    const existing = orders.find(
      (o) => o.idempotencyKey === draft.idempotencyKey
    );
    if (existing) {
      return { order: existing, duplicate: true };
    }

    const id = `SLBM-${Math.floor(1000 + Math.random() * 9000)}`;
    const initialStatus =
      demoScenario === "f7_timeout" ? "Checking" : "Submitted";
    const newOrder = createOrderFromDraft(draft, id, initialStatus);

    set((state) => ({
      orders: [newOrder, ...state.orders],
    }));

    track("slbm_order_placed", {
      orderId: id,
      symbol: draft.symbol,
      qty: draft.qty,
      tenureMonths: draft.tenureMonths,
      feePct: draft.feePct,
      scenario: demoScenario,
    });

    get().scheduleLifecycle(id);
    return { order: newOrder, duplicate: false };
  },

  dispatchOrderAction: (orderId, action) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? transitionOrder(o, action) : o
      ),
    }));

    if (action.type === "MATCH") {
      track("slbm_order_matched", { orderId, partial: false });
    } else if (action.type === "PARTIAL_MATCH") {
      track("slbm_order_matched", {
        orderId,
        partial: true,
        matchedQty: action.matchedQty,
      });
    } else if (action.type === "REJECT") {
      track("slbm_order_rejected", { orderId, reason: action.reason });
    } else if (action.type === "EXPIRE") {
      track("slbm_order_expired", { orderId });
    } else if (action.type === "REQUEST_RECALL") {
      track("slbm_recall_requested", { orderId });
      get().addToast("Recall requested — expected return in T+2 settlement days.", "warn");
    } else if (action.type === "CANCEL") {
      get().addToast("Order cancelled. Shares remain free in demat.", "info");
    } else if (action.type === "CANCEL_REMAINDER") {
      get().addToast("Pending remainder cancelled. Matched shares remain active.", "info");
    } else if (action.type === "MODIFY_FEE") {
      get().addToast(`Fee lowered to ${action.feePct.toFixed(1)}% p.a.`, "ok");
    } else if (action.type === "SET_ALERT") {
      get().addToast("Alert set — we will notify you if borrower demand rises.", "info");
    }
  },

  scheduleLifecycle: (orderId, forceHappy = false) => {
    const { activeTimers } = get();
    // Clear any existing timers for this order
    if (activeTimers[orderId]) {
      activeTimers[orderId].forEach((t) => window.clearTimeout(t));
    }

    const timers: number[] = [];

    const t1 = window.setTimeout(() => {
      const current = get().orders.find((o) => o.id === orderId);
      if (!current) return;
      if (current.status === "Cancelled" || current.status === "Closed") return;

      const holding = get().holdings.find((h) => h.symbol === current.symbol);
      const freeQty = holding
        ? Math.max(0, holding.totalQty - holding.pledgedQty)
        : current.qty;
      const scenario = forceHappy ? "happy" : get().demoScenario;

      // Natural F1 if user tries to lend more than freeQty (e.g., 100 RELIANCE when 12 are pledged), or forced F1
      if (scenario === "f1_rejected" || current.qty > freeQty) {
        const pledged = holding?.pledgedQty || 12;
        const total = holding?.totalQty || 100;
        const free = Math.max(0, total - pledged);
        get().dispatchOrderAction(orderId, {
          type: "REJECT",
          reason: `${pledged} of your ${total} shares are pledged`,
          suggestedQty: free,
        });
        return;
      }

      get().dispatchOrderAction(orderId, { type: "ACCEPT" });

      // Stage 2: Pending -> Matched / PartiallyMatched / Expired (~4s)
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
          // Transition Matched -> Active shortly after so user sees Active in timeline & My Lending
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

  resetAll: () => {
    const { activeTimers } = get();
    Object.values(activeTimers)
      .flat()
      .forEach((t) => window.clearTimeout(t));
    clearSession();
    set({
      holdings: INITIAL_HOLDINGS,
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
