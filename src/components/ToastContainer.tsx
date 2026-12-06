import { X, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { useSlbmStore } from "@/state/store";

export function ToastContainer() {
  const { toasts, dismissToast } = useSlbmStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 left-6 right-6 sm:left-auto sm:right-6 sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === "ok"
            ? CheckCircle2
            : t.tone === "warn"
            ? AlertTriangle
            : Info;
        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto bg-ground-inverse text-text-inverse border-2 border-ground-alt shadow-[4px_4px_0_0_#507DBC] p-3.5 flex items-start justify-between gap-3 font-mono text-small"
          >
            <div className="flex items-start gap-2.5">
              <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="min-w-[28px] min-h-[28px] flex items-center justify-center text-text-inverse hover:bg-text-2 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
