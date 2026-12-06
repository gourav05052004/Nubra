import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

const STEPS = [
  {
    num: "01",
    title: "Shares move out",
    body: "You pick an eligible stock, quantity, tenure and fee. Your shares are offered to the exchange SLBM book and blocked for lending.",
    flowLabel: "Shares → Exchange SLBM",
  },
  {
    num: "02",
    title: "Collateral moves in",
    body: "A borrower matches your offer and deposits cash or approved collateral with the clearing corporation, marked to market daily.",
    flowLabel: "Borrower Collateral → Clearing Corp",
  },
  {
    num: "03",
    title: "Fee flows back to you",
    body: "The lending fee accrues daily over the tenure. At maturity (or early recall), your shares return to your demat and the fee is credited.",
    flowLabel: "Fee + Shares → Your Demat",
  },
];

export function HowItWorksAct() {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  // Scroll-driven progression when section is in view (disabled under reduced motion)
  useEffect(() => {
    if (reduceMotion) return;
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Map section position to [0, 1] across comfortable reading range
      const totalTravel = Math.max(1, rect.height - vh * 0.5);
      const progressed = Math.min(1, Math.max(0, (vh * 0.4 - rect.top) / totalTravel));
      if (progressed < 0.33) setActiveStep(0);
      else if (progressed < 0.67) setActiveStep(1);
      else setActiveStep(2);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduceMotion]);

  return (
    <section
      id="process"
      ref={sectionRef}
      className="bg-ground-alt ledger-grid-bg band-pad"
    >
      <div className="container-page">
        <div className="max-w-2xl mb-8">
          <div className="text-small uppercase tracking-wider text-text-2 mb-2">
            How lending works
          </div>
          <h2 className="text-h1">Three steps from idle to earning</h2>
        </div>

        {/* Reduced motion: static three-panel version */}
        {reduceMotion ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => (
              <div key={step.num} className="bg-ground brutal-card p-6">
                <div className="font-display font-bold text-[56px] leading-none text-text mb-3">
                  {step.num}
                </div>
                <h3 className="text-h2 mb-2">{step.title}</h3>
                <p className="text-base text-text-2 mb-4">{step.body}</p>
                <div className="bg-surface px-3 py-2 border-2 border-text font-mono text-small text-text font-medium">
                  {step.flowLabel}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Sticky SVG 3-node settlement diagram */}
            <div className="lg:col-span-7 lg:sticky lg:top-24 bg-ground brutal-card-lg p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="text-small font-mono uppercase tracking-wider text-text-3 font-medium">
                  Settlement flow · Step {STEPS[activeStep].num} of 03
                </span>
                <span className="text-small font-mono px-2.5 py-0.5 bg-accent border-2 border-text text-text font-medium">
                  {STEPS[activeStep].flowLabel}
                </span>
              </div>

              <svg
                viewBox="0 0 640 220"
                className="w-full h-auto block"
                role="img"
                aria-label="Three-node settlement diagram: You, Clearing corporation, and Borrower"
              >
                <desc>
                  Interactive diagram showing shares moving from You to Clearing
                  corporation, collateral moving from Borrower to Clearing
                  corporation, and fee flowing back to You.
                </desc>

                {/* Connectors */}
                {/* You -> Clearing Corp */}
                <line
                  x1="168"
                  y1="95"
                  x2="248"
                  y2="95"
                  stroke={activeStep === 0 ? "#04080F" : "#1E2D45"}
                  strokeWidth={activeStep === 0 ? "3" : "1.5"}
                />
                {/* Clearing Corp -> Borrower */}
                <line
                  x1="392"
                  y1="95"
                  x2="472"
                  y2="95"
                  stroke={activeStep === 1 ? "#04080F" : "#1E2D45"}
                  strokeWidth={activeStep === 1 ? "3" : "1.5"}
                />
                {/* Return fee path (bottom arc in square orthogonals) */}
                <polyline
                  points="540,140 540,188 100,188 100,140"
                  fill="none"
                  stroke={activeStep === 2 ? "#04080F" : "#5E7896"}
                  strokeWidth={activeStep === 2 ? "3" : "1.5"}
                  strokeDasharray={activeStep === 2 ? "none" : "5 4"}
                />

                {/* Animated square packet indicators */}
                {activeStep === 0 && (
                  <rect x="200" y="88" width="14" height="14" fill="#507DBC" stroke="#04080F" strokeWidth="2" />
                )}
                {activeStep === 1 && (
                  <rect x="426" y="88" width="14" height="14" fill="#507DBC" stroke="#04080F" strokeWidth="2" />
                )}
                {activeStep === 2 && (
                  <rect x="313" y="181" width="14" height="14" fill="#507DBC" stroke="#04080F" strokeWidth="2" />
                )}

                {/* Node 1: You */}
                <rect
                  x="28"
                  y="50"
                  width="140"
                  height="90"
                  fill={activeStep === 0 || activeStep === 2 ? "#A1C6EA" : "#BBD1EA"}
                  stroke="#04080F"
                  strokeWidth={activeStep === 0 || activeStep === 2 ? "3" : "2"}
                />
                <text
                  x="98"
                  y="88"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="15"
                  fontWeight="700"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  You
                </text>
                <text
                  x="98"
                  y="110"
                  textAnchor="middle"
                  fill="#111B2B"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Demat holder
                </text>

                {/* Node 2: Clearing corporation */}
                <rect
                  x="248"
                  y="50"
                  width="144"
                  height="90"
                  fill={activeStep === 1 ? "#507DBC" : "#BBD1EA"}
                  stroke="#04080F"
                  strokeWidth={activeStep === 1 ? "3" : "2"}
                />
                <text
                  x="320"
                  y="84"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  Clearing corp
                </text>
                <text
                  x="320"
                  y="104"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Guarantees trade
                </text>
                <text
                  x="320"
                  y="122"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Holds collateral
                </text>

                {/* Node 3: Borrower */}
                <rect
                  x="472"
                  y="50"
                  width="140"
                  height="90"
                  fill={activeStep === 1 ? "#A1C6EA" : "#BBD1EA"}
                  stroke="#04080F"
                  strokeWidth={activeStep === 1 ? "3" : "2"}
                />
                <text
                  x="542"
                  y="88"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="15"
                  fontWeight="700"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  Borrower
                </text>
                <text
                  x="542"
                  y="110"
                  textAnchor="middle"
                  fill="#111B2B"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Posts margin + fee
                </text>

                {/* Bottom return label */}
                <text
                  x="320"
                  y="212"
                  textAnchor="middle"
                  fill="#04080F"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Lending fee + returned shares flow back to your demat
                </text>
              </svg>
            </div>

            {/* Right: 3 interactive step cards with huge Plex Sans numerals */}
            <div className="lg:col-span-5 space-y-4">
              {STEPS.map((step, idx) => {
                const isActive = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    aria-pressed={isActive}
                    className={`w-full text-left p-6 transition-all min-h-[44px] ${
                      isActive
                        ? "bg-ground brutal-card"
                        : "bg-surface border-2 border-text hover:bg-ground"
                    }`}
                  >
                    <div className="flex items-start gap-5">
                      <span
                        className={`font-display font-bold text-[52px] leading-none shrink-0 px-2 py-1 border-2 border-text ${
                          isActive ? "bg-accent text-text" : "bg-ground text-text"
                        }`}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h3 className="text-h2 text-text mb-1">{step.title}</h3>
                        <p className="text-small text-text-2">{step.body}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
