import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Wordmark } from "./Wordmark";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/holdings", label: "Holdings" },
  { to: "/slbm", label: "SLBM" },
  { to: "/slbm/my-lending", label: "My Lending" },
  { to: "/slbm#faq", label: "Help" },
];

export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 bg-ground border-b-2 border-text">
      <div className="container-page flex items-center justify-between py-3.5 min-h-[72px]">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="text-text no-underline flex items-center"
            aria-label="Nubra SLBM Home"
          >
            <Wordmark />
          </Link>
        </div>

        {/* Desktop nav */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-3"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.to !== "/slbm#faq" &&
              (location.pathname === item.to ||
                (item.to === "/slbm" && location.pathname === "/slbm"));
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`text-base font-mono no-underline px-3 py-1.5 border-2 transition-colors ${
                  active
                    ? "bg-ground-alt border-text text-text font-semibold shadow-[2px_2px_0_0_#04080F]"
                    : "border-transparent text-text-2 hover:border-text hover:bg-surface"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center">
          <Link to="/slbm/lend/RELIANCE" className="btn-primary">
            Start lending
          </Link>
        </div>

        {/* Mobile Menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          className="md:hidden btn-secondary px-4 py-2 min-h-[44px]"
        >
          {menuOpen ? (
            <>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Menu className="w-4 h-4" aria-hidden="true" />
              <span>Menu</span>
            </>
          )}
        </button>
      </div>

      {/* Full-width mobile menu list */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden bg-surface border-t-2 border-b-2 border-text"
        >
          <div className="container-page py-4 flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] flex items-center px-2 text-base font-mono text-text no-underline hover:bg-ground"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2">
              <Link
                to="/slbm/lend/RELIANCE"
                onClick={() => setMenuOpen(false)}
                className="btn-primary w-full"
              >
                Start lending
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
