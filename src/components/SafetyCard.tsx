import { useState } from "react";
import { ShieldCheck, ChevronDown, ChevronUp, Landmark, Lock, UserCheck } from "lucide-react";
import { track } from "@/lib/track";
import { IllustrativeTag } from "./IllustrativeTag";

const SAFETY_LAYERS = [
  {
    layer: "Layer 01 · Central Counterparty",
    title: "Exchange clearing",
    detail:
      "The clearing corporation acts as central counterparty under applicable exchange/clearing rules so you do not bear direct bilateral borrower risk.",
    Icon: Landmark,
  },
  {
    layer: "Layer 02 · Margin Protection",
    title: "Borrower collateral",
    detail:
      "Borrowers post cash or approved securities above share value, marked to market daily per clearing corporation norms.",
    Icon: Lock,
  },
  {
    layer: "Layer 03 · Demat Custody",
    title: "Your ownership",
    detail:
      "Beneficial ownership stays with you and the lent quantity returns at series reverse-leg or recall settlement, subject to rules.",
    Icon: UserCheck,
  },
];

export function SafetyCard() {
  const [expanded, setExpanded] = useState(false);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      track("slbm_safety_expanded", { source: "safety_card" });
    }
  };

  return (
    <div id="safety" className="bg-surface brutal-card p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <ShieldCheck className="w-6 h-6 shrink-0 mt-0.5 text-text" aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="text-h2">Is it safe?</h3>
              <IllustrativeTag variant="badge" />
            </div>
            <p className="text-base text-text-2 leading-relaxed">
              Your beneficial ownership stays intact. Settlement protection and
              borrower collateral are governed by exchange &amp; clearing
              corporation rules (subject to compliance verification). You earn a
              lending fee; you cannot sell lent shares until they return.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          className="btn-secondary w-full md:w-auto justify-between shrink-0"
        >
          <span>
            {expanded
              ? "Hide settlement details"
              : "How settlement protection works"}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Three labelled layers strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SAFETY_LAYERS.map(({ layer, title, detail, Icon }) => (
          <div key={title} className="bg-ground p-5 ledger-card-strong flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-small font-mono text-text-3 font-medium">{layer}</span>
                <span className="w-7 h-7 bg-ground-alt border border-text flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-text" aria-hidden="true" />
                </span>
              </div>
              <h4 className="font-display font-bold text-lg text-text mb-1.5">
                {title}
              </h4>
              <p className="text-small text-text-2 leading-relaxed">{detail}</p>
            </div>
          </div>
        ))}
      </div>

      {expanded && (
        <div className="pt-4 border-t-2 border-text grid grid-cols-1 md:grid-cols-3 gap-4 text-small text-text-2">
          <div>
            <strong>Counterparty risk:</strong> Clearing corporation acts as
            buyer to every seller and seller to every buyer.
          </div>
          <div>
            <strong>Default buffer:</strong> Collateral haircuts and daily
            mark-to-market protect lenders against borrower default.
          </div>
          <div>
            <strong>Settlement timeline:</strong> Shares return on the fixed
            series reverse-leg date, or via exchange recall processing (subject
            to clearing rules).
          </div>
        </div>
      )}
    </div>
  );
}
