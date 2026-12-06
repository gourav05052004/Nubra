import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { StockPriceChart } from "@/components/Charts";
import { AnimatedINRRange } from "@/components/AnimatedINR";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { useSlbmStore } from "@/state/store";
import { estimateEarnings } from "@/lib/estimate";
import { formatINR } from "@/lib/format";
import { track } from "@/lib/track";

export function StockPage() {
  const { symbol = "reliance" } = useParams();
  const { holdings } = useSlbmStore();

  const holding = holdings.find(
    (h) => h.symbol.toLowerCase() === symbol.toLowerCase()
  );

  useEffect(() => {
    if (holding?.eligible) {
      track("slbm_entry_viewed", {
        surface: "stock_page",
        symbol: holding.symbol,
      });
    }
  }, [holding]);

  if (!holding) {
    return (
      <div className="min-h-screen flex flex-col bg-ground text-text">
        <AppHeader />
        <main className="flex-1 container-page py-12">
          <div className="bg-surface p-6 max-w-lg space-y-4 border border-hairline">
            <h1 className="text-h1">Stock not found</h1>
            <p className="text-base text-text-2">
              We couldn&apos;t find &ldquo;{symbol.toUpperCase()}&rdquo; in your
              sample holdings.
            </p>
            <Link to="/holdings" className="btn-primary">
              Back to holdings
            </Link>
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  const est = holding.eligible
    ? estimateEarnings(holding.availableQty, holding.feePerShareBand, 1)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />

      <main className="flex-1 container-page py-8 space-y-6">
        <div>
          <Link
            to="/holdings"
            className="inline-flex items-center gap-2 text-small text-text-2 hover:text-text min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to holdings</span>
          </Link>
        </div>

        {/* Stock header + Square Price Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-surface brutal-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-small text-text-3 mb-1">NSE · Equity</div>
                <h1 className="text-h1">{holding.symbol}</h1>
                <div className="text-base text-text-2">{holding.name}</div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-small text-text-3">Last traded price</div>
                <div className="text-figure font-mono">
                  {formatINR(holding.price)}
                </div>
              </div>
            </div>

            <div className="bg-ground p-4 border-2 border-text">
              <div className="flex items-center justify-between gap-2 mb-2 text-small text-text-3 font-mono">
                <span>12-week price trend</span>
                <IllustrativeTag />
              </div>
              <StockPriceChart
                series={holding.priceSeries}
                symbol={holding.symbol}
              />
            </div>
          </div>

          {/* Holding block */}
          <div className="lg:col-span-5 bg-surface brutal-card p-6 space-y-5">
            <div className="text-small uppercase tracking-wider text-text-3">
              Your holding
            </div>

            <div className="grid grid-cols-2 gap-4 text-small">
              <div className="bg-ground p-4 border-2 border-text">
                <div className="text-text-3 mb-1">Total held</div>
                <div className="font-mono font-medium text-lg">
                  {holding.totalQty} shares
                </div>
              </div>
              <div className="bg-ground-alt p-4 border-2 border-text">
                <div className="text-text-3 mb-1">Available to lend</div>
                <div className="font-mono font-medium text-lg">
                  {holding.availableQty} shares
                </div>
              </div>
              <div className="bg-ground p-4 border-2 border-text">
                <div className="text-text-3 mb-1">Pledged</div>
                <div className="font-mono font-medium text-lg">
                  {holding.pledgedQty} shares
                </div>
              </div>
              <div className="bg-ground p-4 border-2 border-text">
                <div className="text-text-3 mb-1">Reserved / Lent</div>
                <div className="font-mono font-medium text-lg">
                  {holding.reservedQty} / {holding.lentQty}
                </div>
              </div>
            </div>

            <div className="bg-ground p-4 border-2 border-text flex items-center justify-between text-small font-mono">
              <span className="text-text-3">Idle in demat</span>
              <span className="font-medium text-text">
                {holding.idleDays} days
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled
                  title="Spot equity trading is disabled in this SLBM prototype"
                  className="btn-secondary flex-1"
                >
                  Buy more
                </button>
                <button
                  type="button"
                  disabled
                  title="Spot equity trading is disabled in this SLBM prototype"
                  className="btn-secondary flex-1"
                >
                  Sell
                </button>
              </div>
              <div className="text-[13px] font-mono text-text-3">
                Spot Buy/Sell disabled in this SLBM prototype
              </div>
            </div>
          </div>
        </div>

        {/* SLBM Inverse-ground module — only shown when eligible */}
        {holding.eligible && est ? (
          <div className="bg-ground-inverse text-text-inverse brutal-card-lg-inverse p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-small uppercase tracking-wider text-text-inverse/75">
                  <span>SLBM · Earn on idle shares</span>
                  <IllustrativeTag inverse />
                </div>
                <h2 className="text-h2 text-text-inverse">
                  You hold {holding.totalQty} shares. Lend them and earn about{" "}
                  <span className="font-mono">
                    <AnimatedINRRange low={est.low} high={est.high} />
                  </span>
                </h2>
                <p className="text-small text-text-inverse/80 font-mono">
                  Estimated gross fee for Mar 2027 series on{" "}
                  {holding.availableQty} available shares (before charges ·{" "}
                  {est.timestamp}). Shares stay yours.
                </p>
              </div>
              <div className="shrink-0 flex flex-wrap gap-3">
                <Link
                  to={`/slbm?stock=${holding.symbol}`}
                  onClick={() =>
                    track("slbm_entry_clicked", {
                      surface: "stock_banner",
                      symbol: holding.symbol,
                    })
                  }
                  className="btn-inverse w-full md:w-auto"
                >
                  <span>Explore SLBM</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {holding.availableQty > 0 && (
                  <Link
                    to={`/slbm/lend/${holding.symbol}`}
                    onClick={() =>
                      track("slbm_lend_tapped", {
                        symbol: holding.symbol,
                        source: "stock_banner_direct",
                      })
                    }
                    className="btn-inverse-outline w-full md:w-auto"
                  >
                    Lend {holding.availableQty} shares
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-surface brutal-card p-6 flex items-start gap-3">
            <Info className="w-5 h-5 shrink-0 mt-0.5 text-text-3" aria-hidden="true" />
            <div>
              <div className="font-display font-semibold text-base">
                Not eligible for SLBM lending
              </div>
              <p className="text-small text-text-3 mt-1">
                {holding.ineligibleReason}
              </p>
            </div>
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
