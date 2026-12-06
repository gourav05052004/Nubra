export type SlbmEventName =
  | "slbm_entry_viewed"
  | "slbm_entry_clicked"
  | "slbm_landing_viewed"
  | "slbm_safety_expanded"
  | "slbm_estimator_used"
  | "slbm_lend_tapped"
  | "slbm_ticket_opened"
  | "slbm_ticket_field_changed"
  | "slbm_consent_checked"
  | "slbm_order_placed"
  | "slbm_order_rejected"
  | "slbm_order_matched"
  | "slbm_first_leg_settled"
  | "slbm_order_expired"
  | "slbm_recall_requested"
  | "slbm_recall_settled"
  | "slbm_complaint_flagged"
  | "slbm_duplicate_blocked"
  | "slbm_balance_inconsistency";

export interface TrackedEvent {
  id: string;
  name: SlbmEventName;
  props?: Record<string, unknown>;
  timestamp: string;
}

type EventListener = (event: TrackedEvent) => void;
const listeners = new Set<EventListener>();

export function subscribeEvents(fn: EventListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function track(
  name: SlbmEventName,
  props?: Record<string, unknown>
): void {
  const event: TrackedEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    props,
    timestamp: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }),
  };

  console.info(`[track] ${name}`, props ?? {});
  listeners.forEach((fn) => fn(event));
}
