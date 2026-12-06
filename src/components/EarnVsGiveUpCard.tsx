import {
  TrendingUp,
  Coins,
  ShieldCheck,
  Gift,
  Lock,
  Vote,
  ArrowLeftRight,
  Clock,
} from "lucide-react";
import { IllustrativeTag } from "./IllustrativeTag";

const EARN_ROWS = [
  {
    Icon: Coins,
    label: "Lending fee income",
    detail: "Earn ~1.2%–2.2% p.a. paid by the borrower.",
  },
  {
    Icon: ShieldCheck,
    label: "Shares stay yours",
    detail: "Exact quantity returns to your demat at maturity.",
  },
  {
    Icon: TrendingUp,
    label: "Keep market upside",
    detail: "Any stock price gains during the loan remain yours.",
  },
  {
    Icon: Gift,
    label: "Dividend treatment",
    detail: "Cash dividends & bonuses pass through per exchange rules.",
  },
];

const GIVE_UP_ROWS = [
  {
    Icon: Lock,
    label: "Cannot sell meanwhile",
    detail: "Lent shares are locked until maturity or recall settles.",
  },
  {
    Icon: Vote,
    label: "Voting rights pause",
    detail: "No AGM/EGM voting rights while shares are on loan.",
  },
  {
    Icon: ArrowLeftRight,
    label: "No margin pledge",
    detail: "Lent shares cannot be pledged for F&O collateral.",
  },
  {
    Icon: Clock,
    label: "Recall timing",
    detail: "Early recall returns shares in T+2 settlement days.",
  },
];

export function EarnVsGiveUpCard() {
  return (
    <div id="tradeoffs" className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* What you earn */}
      <div className="bg-surface brutal-card p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="inline-block bg-ground-alt border-2 border-text px-2 py-0.5 text-[13px] font-mono font-medium uppercase tracking-wider text-text mb-2">
                Upside · Ledger Credit
              </span>
              <h3 className="text-h2">What you earn</h3>
            </div>
            <IllustrativeTag />
          </div>

          <div className="divide-y-2 divide-hairline border-t-2 border-b-2 border-text">
            {EARN_ROWS.map(({ Icon, label, detail }) => (
              <div key={label} className="py-3 flex items-start gap-3">
                <Icon className="w-4 h-4 shrink-0 mt-1 text-text" aria-hidden="true" />
                <div className="text-small">
                  <span className="font-mono font-medium text-text">{label}:</span>{" "}
                  <span className="text-text-2">{detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-small text-text-3 font-mono">
          Fee is earned only when a borrower matches your order.
        </div>
      </div>

      {/* What you give up — equal visual weight per DESIGN.md §1.5 */}
      <div className="bg-surface brutal-card p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="inline-block bg-ground border-2 border-text px-2 py-0.5 text-[13px] font-mono font-medium uppercase tracking-wider text-text mb-2">
                Trade-offs · Ledger Debit
              </span>
              <h3 className="text-h2">What you give up</h3>
            </div>
            <IllustrativeTag />
          </div>

          <div className="divide-y-2 divide-hairline border-t-2 border-b-2 border-text">
            {GIVE_UP_ROWS.map(({ Icon, label, detail }) => (
              <div key={label} className="py-3 flex items-start gap-3">
                <Icon className="w-4 h-4 shrink-0 mt-1 text-text" aria-hidden="true" />
                <div className="text-small">
                  <span className="font-mono font-medium text-text">{label}:</span>{" "}
                  <span className="text-text-2">{detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-small text-text-3 font-mono">
          Shown side-by-side so there are no surprises after placing an order.
        </div>
      </div>
    </div>
  );
}
