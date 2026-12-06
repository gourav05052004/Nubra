import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Wordmark } from "./Wordmark";
import { IllustrativeTag } from "./IllustrativeTag";

export function AppFooter() {
  const [disclosureOpen, setDisclosureOpen] = useState(false);

  return (
    <footer className="bg-ground text-text border-t-2 border-text band-pad pb-24">
      <div className="container-page">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10">
          <div>
            <div className="mb-3">
              <Wordmark size="sm" />
            </div>
            <p className="text-small text-text-3">
              Clickable product prototype for the SLBM page &amp; first lending
              order journey. All prices, fee bands, and settlement figures are
              illustrative mock data.
            </p>
          </div>

          <div>
            <div className="font-display font-semibold text-sm uppercase tracking-wider mb-3">
              Journey
            </div>
            <ul className="space-y-2 text-small">
              <li>
                <Link to="/" className="text-text-2 hover:text-text">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/holdings" className="text-text-2 hover:text-text">
                  Holdings
                </Link>
              </li>
              <li>
                <Link to="/stock/reliance" className="text-text-2 hover:text-text">
                  RELIANCE Stock Page
                </Link>
              </li>
              <li>
                <Link to="/slbm" className="text-text-2 hover:text-text">
                  SLBM Landing
                </Link>
              </li>
              <li>
                <Link to="/slbm/my-lending" className="text-text-2 hover:text-text">
                  My Lending
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-display font-semibold text-sm uppercase tracking-wider mb-3">
              SLBM Guides
            </div>
            <ul className="space-y-2 text-small text-text-2">
              <li>
                <Link to="/slbm#safety" className="text-text-2 hover:text-text">
                  How settlement safety works
                </Link>
              </li>
              <li>
                <Link to="/slbm#tradeoffs" className="text-text-2 hover:text-text">
                  What you earn vs give up
                </Link>
              </li>
              <li>
                <Link to="/slbm#faq" className="text-text-2 hover:text-text">
                  Frequently asked questions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-display font-semibold text-sm uppercase tracking-wider mb-3">
              Prototype Info
            </div>
            <ul className="space-y-2 text-small text-text-3">
              <li>Mock data only (no backend)</li>
              <li className="flex items-center gap-1.5">
                <span>Figures &amp; rules are illustrative</span>
                <IllustrativeTag />
              </li>
              <li>Estimates are not guaranteed returns</li>
            </ul>
          </div>
        </div>

        {/* Collapsible Risk Disclosure (PRD FR2.7) */}
        <div className="bg-surface brutal-card p-6 mb-6">
          <button
            type="button"
            onClick={() => setDisclosureOpen((v) => !v)}
            aria-expanded={disclosureOpen}
            className="w-full flex items-center justify-between text-left min-h-[44px] font-display font-semibold text-base"
          >
            <span>SLBM Risk Disclosure &amp; Illustrative Data Notice</span>
            {disclosureOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {disclosureOpen && (
            <div className="pt-4 text-small text-text-2 space-y-2">
              <p>
                <strong>Estimates are not guaranteed:</strong> Lending fee rates
                depend on live borrower demand in the exchange SLBM order book.
                Shown ₹ ranges are arithmetic estimates based on illustrative
                fee bands and are not assured returns.
              </p>
              <p>
                <strong>Lock-in &amp; rights:</strong> Lent shares
                cannot be sold or pledged until the tenure ends or an early
                recall settles. Voting rights do not apply while shares are on
                loan. Corporate-action and dividend treatment follow exchange
                SLBM rules and are illustrative until confirmed with compliance.{" "}
                <IllustrativeTag />
              </p>
              <p>
                <strong>Regulatory status:</strong> This is a PM case prototype
                with fictional mock holdings and illustrative pricing. Not
                financial or tax advice.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-small text-text-3">
          <span>Prototype for the Nubra PM take-home. Illustrative data</span>
          <span>SLBM Prototype · Neubrutalist Cool Ledger</span>
        </div>
      </div>
    </footer>
  );
}
