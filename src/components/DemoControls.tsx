import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SlidersHorizontal, X, RotateCcw, Terminal } from "lucide-react";
import { DemoScenario, useSlbmStore } from "@/state/store";

const SCENARIO_OPTIONS: Array<{
  id: DemoScenario;
  label: string;
  desc: string;
}> = [
  {
    id: "happy",
    label: "Happy path",
    desc: "Order submits -> Pending (1.5s) -> Matched & Active (4s)",
  },
  {
    id: "f1_rejected",
    label: "Force rejected (F1)",
    desc: "DP/exchange rejects: 12 of 100 shares pledged + 1-tap fix",
  },
  {
    id: "f2_expired",
    label: "Force unmatched (F2)",
    desc: "Pending order expires unmatched -> lower fee / set alert",
  },
  {
    id: "f3_partial",
    label: "Force partial match (F3)",
    desc: "60% matched, 40% pending -> keep / cancel / lower fee",
  },
  {
    id: "f7_timeout",
    label: "Force timeout (F7)",
    desc: "Shows 'checking if order went through' -> auto-resolves",
  },
];

export function DemoControls() {
  const [tab, setTab] = useState<"scenarios" | "events">("scenarios");
  const navigate = useNavigate();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const {
    demoOpen,
    demoScenario,
    demoNoEligible,
    demoUnavailableSymbol,
    events,
    setDemoOpen,
    setDemoScenario,
    setDemoNoEligible,
    setDemoUnavailableSymbol,
    clearEvents,
    resetAll,
  } = useSlbmStore();

  useEffect(() => {
    if (!demoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDemoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demoOpen, setDemoOpen]);

  const handleSelectScenario = (id: DemoScenario) => {
    setDemoScenario(id);
  };

  if (!demoOpen) {
    return (
      <div className="fixed bottom-3 right-3 z-50">
        <button
          type="button"
          onClick={() => setDemoOpen(true)}
          className="min-h-[44px] px-3 py-1.5 bg-ground text-text border-2 border-hairline shadow-[2px_2px_0_0_#04080F] font-mono text-[13px] font-medium flex items-center gap-2 hover:bg-surface hover:border-text transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4 text-text-2" aria-hidden="true" />
          <span>Demo controls</span>
          {events.length > 0 && (
            <span className="px-1.5 py-0.5 bg-surface text-text border border-hairline text-[12px] font-semibold">
              {events.length}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Mobile backdrop (<1024px) */}
      <div
        className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        onClick={() => setDemoOpen(false)}
        aria-hidden="true"
      />

      {/* Docked side drawer on >=1024px (resizes page via App.tsx lg:pr-[320px]); bottom sheet on <1024px */}
      <aside
        role="dialog"
        aria-label="Demo controls panel"
        className="fixed z-50 bg-ground border-text flex flex-col
          inset-x-0 bottom-0 max-h-[78vh] border-t-2
          lg:inset-x-auto lg:top-0 lg:right-0 lg:bottom-0 lg:w-[320px] lg:max-h-none lg:border-t-0 lg:border-l-2"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-ground-inverse text-text-inverse border-b-2 border-text shrink-0">
          <div className="flex items-center gap-2 font-mono text-small font-medium">
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Demo controls</span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setDemoOpen(false)}
            aria-label="Close Demo controls"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-text-inverse hover:bg-text-2"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-hairline bg-surface shrink-0">
          <button
            type="button"
            onClick={() => setTab("scenarios")}
            className={`min-h-[44px] font-mono text-small font-medium ${
              tab === "scenarios"
                ? "bg-ground border-b-2 border-text text-text"
                : "text-text-3"
            }`}
          >
            Scenarios
          </button>
          <button
            type="button"
            onClick={() => setTab("events")}
            className={`min-h-[44px] font-mono text-small font-medium flex items-center justify-center gap-1.5 ${
              tab === "events"
                ? "bg-ground border-b-2 border-text text-text"
                : "text-text-3"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Event log ({events.length})</span>
          </button>
        </div>

        {/* Body */}
        {tab === "scenarios" ? (
          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            <div className="text-small text-text-3">
              Select outcome for the next placed order:
            </div>
            <div className="space-y-1.5">
              {SCENARIO_OPTIONS.map((opt) => {
                const active = demoScenario === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectScenario(opt.id)}
                    className={`w-full text-left p-2.5 border-2 transition-colors min-h-[44px] ${
                      active
                        ? "border-text bg-ground-alt shadow-[3px_3px_0_0_#04080F]"
                        : "border-text bg-ground hover:bg-surface"
                    }`}
                  >
                    <div className="font-mono text-small font-medium text-text">
                      {opt.label}
                    </div>
                    <div className="text-[13px] text-text-3">{opt.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-hairline space-y-2">
              <div className="text-small text-text-3">
                Additional edge toggles:
              </div>
              <label className="flex items-center gap-2 min-h-[44px] cursor-pointer text-small">
                <input
                  type="checkbox"
                  checked={demoNoEligible}
                  onChange={(e) => {
                    setDemoNoEligible(e.target.checked);
                    if (e.target.checked) navigate("/slbm");
                  }}
                  className="w-4 h-4 accent-text"
                />
                <span>F6: No eligible shares (empty state)</span>
              </label>

              <label className="flex items-center gap-2 min-h-[44px] cursor-pointer text-small">
                <input
                  type="checkbox"
                  checked={demoUnavailableSymbol !== null}
                  onChange={(e) =>
                    setDemoUnavailableSymbol(
                      e.target.checked ? "RELIANCE" : null
                    )
                  }
                  className="w-4 h-4 accent-text"
                />
                <span>F4: RELIANCE shares unavailable in ticket</span>
              </label>
            </div>

            <div className="pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => {
                  resetAll();
                  navigate("/holdings");
                }}
                className="btn-secondary w-full py-2 min-h-[44px] text-small"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset all data</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 overflow-y-auto flex-1 space-y-3">
            {/* Live Funnel & Guardrail snapshot tied to the PM metrics spec */}
            <div className="bg-surface p-3 border-2 border-text space-y-2">
              <div className="text-[13px] font-mono uppercase tracking-wider text-text-3">
                Live funnel &amp; guardrails
              </div>
              <div className="grid grid-cols-2 gap-2 text-[13px] font-mono">
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">Landing</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_landing_viewed").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">Ticket</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_ticket_opened").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">Placed (1st/Rep)</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_order_placed" && e.props?.lenderType === "first_time").length}
                    /
                    {events.filter((e) => e.name === "slbm_order_placed" && e.props?.lenderType === "repeat").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">1st-leg settled</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_first_leg_settled").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">Recalls / Settled</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_recall_requested").length}
                    /
                    {events.filter((e) => e.name === "slbm_recall_settled").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">G1 Complaints</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_complaint_flagged").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">G2 Rejects</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_order_rejected").length}
                  </span>
                </div>
                <div className="bg-ground px-2 py-1.5 border border-text flex justify-between">
                  <span className="text-text-2">Dup/Bal Guard</span>
                  <span className="font-medium text-text">
                    {events.filter((e) => e.name === "slbm_duplicate_blocked").length}
                    /
                    {events.filter((e) => e.name === "slbm_balance_inconsistency").length}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-small text-text-3">
                PRD §4.4 analytics stream
              </span>
              <button
                type="button"
                onClick={clearEvents}
                className="text-small underline text-text-2 hover:text-text min-h-[44px] px-2"
              >
                Clear
              </button>
            </div>
            {events.length === 0 ? (
              <div className="bg-surface p-4 text-small text-text-3">
                No events yet. Navigate through Holdings → SLBM → Order Ticket
                to see events fire.
              </div>
            ) : (
              <ul className="space-y-2">
                {events.map((ev) => (
                  <li
                    key={ev.id}
                    className="bg-surface p-2.5 border border-hairline text-small"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-text break-all">
                        {ev.name}
                      </span>
                      <span className="text-text-3 shrink-0">
                        {ev.timestamp}
                      </span>
                    </div>
                    {ev.props && Object.keys(ev.props).length > 0 && (
                      <div className="text-text-3 mt-1 break-all">
                        {JSON.stringify(ev.props)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
