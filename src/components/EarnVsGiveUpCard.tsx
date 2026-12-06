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
      <div className="bg-surface p-6 flex flex-col justify-between border border-hairline">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <div className="text-small uppercase tracking-wider text-text-3">
                Upside · Ledger Credit
              </div>
              <h3 className="text-h2">What you earn</h3>
            </div>
            <IllustrativeTag />
          </div>

          <div className="divide-y divide-hairline border-t border-b border-hairline">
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
      <div className="bg-surface p-6 flex flex-col justify-between border border-hairline">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <div className="text-small uppercase tracking-wider text-text-3">
                Trade-offs · Ledger Debit
              </div>
              <h3 className="text-h2">What you give up</h3>
            </div>
            <IllustrativeTag />
          </div>

          <div className="divide-y divide-hairline border-t border-b border-hairline">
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
