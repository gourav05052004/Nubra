import { useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { RecallModal } from "@/components/RecallModal";
import {
  CumulativeEarningsAreaChart,
  EmptyStateSquareArt,
} from "@/components/Charts";
import { AnimatedINR } from "@/components/AnimatedINR";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { LendOrder } from "@/state/orderMachine";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";

type LendingTab = "Active" | "Pending" | "Closed";

export function MyLendingPage() {
  const { orders, dispatchOrderAction } = useSlbmStore();
  const [tab, setTab] = useState<LendingTab>("Active");
  const [recallTarget, setRecallTarget] = useState<LendOrder | null>(null);

  const activeOrders = orders.filter((o) =>
    ["Active", "Matched", "Recalled"].includes(o.status)
  );
  const pendingOrders = orders.filter((o) =>
    ["Submitted", "Checking", "Pending", "PartiallyMatched", "Expired"].includes(
      o.status
    )
  );
  const closedOrders = orders.filter((o) =>
    ["Closed", "Cancelled", "Rejected"].includes(o.status)
  );

  const visibleOrders =
    tab === "Active"
      ? activeOrders
      : tab === "Pending"
      ? pendingOrders
      : closedOrders;

  const totalEarned = orders.reduce((sum, o) => sum + o.earnedToDate, 0);

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1 container-page py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-small uppercase tracking-wider text-text-3 mb-1">
              SLBM Portfolio
            </div>
            <h1 className="text-h1">My Lending</h1>
          </div>

          <div className="bg-surface px-5 py-3 border border-hairline">
            <div className="flex items-center gap-2 text-small text-text-3">
              <span>Total earned to date</span>
              <IllustrativeTag />
            </div>
            <div className="text-figure font-mono">
              <AnimatedINR value={totalEarned} />
            </div>
          </div>
        </div>

        {/* Square segmented tabs */}
        <div
          className="grid grid-cols-3 divide-x divide-hairline bg-surface border border-hairline mb-6"
          role="tablist"
          aria-label="Lending status filter"
        >
          {(
            [
              { key: "Active", count: activeOrders.length },
              { key: "Pending", count: pendingOrders.length },
              { key: "Closed", count: closedOrders.length },
            ] as const
          ).map((item) => {
            const selected = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.key)}
                className={`min-h-[48px] px-4 py-2 font-mono text-small font-medium ${
                  selected
                    ? "bg-ground outline outline-2 -outline-offset-2 outline-text text-text"
                    : "text-text-3 hover:text-text"
                }`}
              >
                {item.key} ({item.count})
              </button>
            );
          })}
        </div>

        {/* Orders list */}
        {visibleOrders.length === 0 ? (
          <div className="bg-surface p-8 border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-3 max-w-lg">
              <h2 className="text-h2">No {tab.toLowerCase()} lends</h2>
              <p className="text-base text-text-2">
                {tab === "Active"
                  ? "Once a lend order matches with a borrower, it will appear here with daily fee accrual."
                  : tab === "Pending"
                  ? "Orders waiting for a borrower match appear here."
                  : "Completed, cancelled, or rejected orders appear here."}
              </p>
              <Link to="/slbm" className="btn-primary">
                Explore SLBM
              </Link>
            </div>
            <EmptyStateSquareArt label={`No ${tab.toLowerCase()} lends illustration`} />
          </div>
        ) : (
          <div className="space-y-4">
            {visibleOrders.map((order) => {
              const est = estimateEarnings(
                order.matchedQty || order.qty,
                order.price,
                [order.feePct, order.feePct],
                order.tenureDays
              );
              const projectedTotal = Math.max(est.mid, order.earnedToDate);
              const elapsedDays =
                order.status === "Closed"
                  ? order.tenureDays
                  : order.status === "Active" || order.status === "Matched"
                  ? Math.max(1, Math.min(order.tenureDays, 12))
                  : 0;
              const progressPct = Math.round(
                (elapsedDays / Math.max(1, order.tenureDays)) * 100
              );

              return (
                <div
                  key={order.id}
                  className="bg-surface row-lift p-6 space-y-5 border border-hairline"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-7 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="text-h2">{order.symbol}</span>
                            <span
                              className={`text-small font-mono px-2 py-0.5 ${
                                order.status === "Active" ||
                                order.status === "Matched"
                                  ? "bg-status-ok-tint text-status-ok"
                                  : order.status === "Rejected"
                                  ? "bg-status-error-tint text-status-error"
                                  : order.status === "Recalled" ||
                                    order.status === "Expired" ||
                                    order.status === "PartiallyMatched"
                                  ? "bg-status-warn-tint text-status-warn"
                                  : "bg-ground text-text-2"
                              }`}
                            >
                              {order.status === "Recalled"
                                ? "Recall requested (F5)"
                                : order.status}
                            </span>
                          </div>
                          <div className="text-small text-text-3 font-mono mt-1">
                            Order {order.id} · {order.matchedQty || order.qty}{" "}
                            shares · {order.feePct.toFixed(1)}% p.a.
                          </div>
                        </div>

                        <div className="text-left sm:text-right font-mono">
                          <div className="text-small text-text-3">
                            Earned to date
                          </div>
                          <div className="text-h2">
                            <AnimatedINR value={order.earnedToDate} />
                          </div>
                        </div>
                      </div>

                      {/* Accrual progress bar */}
                      <div>
                        <div className="flex justify-between text-[13px] font-mono text-text-3 mb-1">
                          <span>
                            Tenure progress: {elapsedDays} / {order.tenureDays}{" "}
                            days
                          </span>
                          <span>
                            {progressPct}% · Est. total {formatINR(projectedTotal)}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-ground border border-hairline">
                          <div
                            className="h-full bg-text"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      {order.status === "Recalled" && (
                        <div className="bg-status-warn-tint text-status-warn p-3 text-small font-mono">
                          Early recall submitted — shares return in T+2
                          settlement days; you keep fees earned until return.
                        </div>
                      )}
                    </div>

                    {/* Cumulative earnings area chart */}
                    <div className="lg:col-span-5 bg-ground p-3 border border-hairline">
                      <CumulativeEarningsAreaChart
                        earnedToDate={order.earnedToDate}
                        projectedTotal={projectedTotal}
                        tenureDays={order.tenureDays}
                        symbol={order.symbol}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-small">
                    <div className="font-mono text-text-2 inline-flex items-center gap-2 flex-wrap">
                      <span>
                        Return date: <strong>{order.returnDate}</strong>
                      </span>
                      {order.status === "Recalled" && (
                        <>
                          <span>· Early recall in progress (T+2)</span>
                          <IllustrativeTag />
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/slbm/order/${order.id}`}
                        className="btn-secondary py-2 px-4 min-h-[44px]"
                      >
                        View status
                      </Link>

                      {(order.status === "Active" ||
                        order.status === "Matched") && (
                        <button
                          type="button"
                          onClick={() => setRecallTarget(order)}
                          className="btn-primary py-2 px-4 min-h-[44px]"
                        >
                          Request recall
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {recallTarget && (
        <RecallModal
          order={recallTarget}
          onConfirm={() => {
            dispatchOrderAction(recallTarget.id, { type: "REQUEST_RECALL" });
            setRecallTarget(null);
          }}
          onClose={() => setRecallTarget(null)}
        />
      )}

      <AppFooter />
    </div>
  );
}
