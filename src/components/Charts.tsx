import { useId } from "react";
import { formatINR } from "@/lib/format";

/**
 * Hand-built neutral SVG charts per DESIGN.md & Part B:
 * - Neutrals only (--text, --text-3, --surface, --ground-alt, --text-inverse)
 * - Hatch / solid / outline patterns to separate series
 * - IBM Plex Mono axis labels, >= 13px or legible SVG labels
 * - Accessible aria-label and <desc>
 */

interface HeroAccrualStepChartProps {
  symbol: string;
  tenureMonths: number;
  lowTotal: number;
  highTotal: number;
}

export function HeroAccrualStepChart({
  symbol,
  tenureMonths,
  lowTotal,
  highTotal,
}: HeroAccrualStepChartProps) {
  const uid = useId();
  const patternId = `hero-hatch-${uid}`;
  const steps = [0, 1, 2, 3].map((m) => {
    const ratio = m <= tenureMonths ? m / tenureMonths : 1;
    return {
      label: m === 0 ? "Day 0" : `M${m}`,
      low: Math.round(lowTotal * ratio),
      high: Math.round(highTotal * ratio),
      active: m <= tenureMonths,
    };
  });

  const maxVal = Math.max(highTotal, 100);
  const w = 360;
  const h = 128;
  const padL = 48;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const xFor = (i: number) => padL + (i / 3) * innerW;
  const yFor = (val: number) => padT + innerH - (val / maxVal) * innerH;

  // Build step path for high & low
  const buildStepPoints = (vals: number[]) => {
    const pts: string[] = [];
    vals.forEach((v, i) => {
      const x = xFor(i);
      const y = yFor(v);
      if (i === 0) {
        pts.push(`${x},${y}`);
      } else {
        pts.push(`${x},${yFor(vals[i - 1])}`);
        pts.push(`${x},${y}`);
      }
    });
    return pts.join(" ");
  };

  const highVals = steps.map((s) => s.high);
  const lowVals = steps.map((s) => s.low);
  const highPolyline = buildStepPoints(highVals);
  const lowPolyline = buildStepPoints(lowVals);

  const areaPoints = `${xFor(0)},${yFor(0)} ${highPolyline} ${xFor(3)},${yFor(0)}`;

  return (
    <div className="bg-ground brutal-card p-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-small font-mono font-medium text-text">
          Accrual step projection · {symbol} ({tenureMonths}m)
        </span>
        <span className="text-small font-mono text-text-3">
          {formatINR(lowTotal)} – {formatINR(highTotal)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto block"
        role="img"
        aria-label={`Step chart showing estimated earnings accrual for ${symbol} over ${tenureMonths} months from ₹0 to ${formatINR(highTotal)}`}
      >
        <desc>
          Neutral step chart comparing low-band solid line and high-band hatched
          earnings projection over {tenureMonths} months.
        </desc>
        <defs>
          <pattern
            id={patternId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="#507DBC" strokeWidth="2" strokeOpacity="0.45" />
          </pattern>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#5E7896"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fill="#1E2D45"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatINR(Math.round(maxVal * t))}
              </text>
            </g>
          );
        })}

        {/* Hatched area under high band */}
        <polygon points={areaPoints} fill={`url(#${patternId})`} />

        {/* High band dashed/outline step */}
        <polyline
          points={highPolyline}
          fill="none"
          stroke="#507DBC"
          strokeWidth="2"
          strokeDasharray="4 3"
        />

        {/* Low band solid step */}
        <polyline
          points={lowPolyline}
          fill="none"
          stroke="#04080F"
          strokeWidth="2.5"
        />

        {/* Square nodes & x-axis */}
        {steps.map((s, i) => {
          const x = xFor(i);
          const y = yFor(s.low);
          return (
            <g key={s.label}>
              <rect
                x={x - 3.5}
                y={y - 3.5}
                width="7"
                height="7"
                fill={s.active ? "#507DBC" : "#BBD1EA"}
                stroke="#04080F"
                strokeWidth="1.5"
              />
              <text
                x={x}
                y={h - 6}
                textAnchor="middle"
                fill="#1E2D45"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-[13px] font-mono text-text-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 bg-text" aria-hidden="true" />
          Low band (solid)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-0.5 border-b border-dashed border-text-3"
            aria-hidden="true"
          />
          High band (hatched)
        </span>
      </div>
    </div>
  );
}

interface MonthlyAccrualBarChartProps {
  months: 1 | 2 | 3;
  lowTotal: number;
  highTotal: number;
}

export function MonthlyAccrualBarChart({
  months,
  lowTotal,
  highTotal,
}: MonthlyAccrualBarChartProps) {
  const uid = useId();
  const patternId = `inv-hatch-${uid}`;

  const data = [1, 2, 3].map((m) => {
    const active = m <= months;
    const low = active ? Math.round((lowTotal / months) * m) : 0;
    const high = active ? Math.round((highTotal / months) * m) : 0;
    return { label: `Month ${m}`, low, high, active };
  });

  const maxVal = Math.max(highTotal, 100);
  const w = 420;
  const h = 160;
  const padL = 54;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const groupW = innerW / 3;
  const barW = Math.min(34, groupW * 0.28);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto block"
      role="img"
      aria-label={`Monthly cumulative earnings bar chart for ${months} month tenure, reaching ${formatINR(lowTotal)} to ${formatINR(highTotal)}`}
    >
      <desc>
        Side-by-side solid and hatched bars comparing low and high estimated
        earnings across months 1 to 3 on inverse ground.
      </desc>
      <defs>
        <pattern
          id={patternId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#A1C6EA" strokeWidth="2.5" />
        </pattern>
      </defs>

      {[0, 0.5, 1].map((t) => {
        const y = padT + innerH * (1 - t);
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="#507DBC"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={y + 4}
              textAnchor="end"
              fill="#DAE3E5"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatINR(Math.round(maxVal * t))}
            </text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const cx = padL + i * groupW + groupW / 2;
        const lowH = d.active ? Math.max(4, (d.low / maxVal) * innerH) : 2;
        const highH = d.active ? Math.max(4, (d.high / maxVal) * innerH) : 2;
        return (
          <g key={d.label}>
            {/* Low bar: solid Glaucous */}
            <rect
              x={cx - barW - 3}
              y={padT + innerH - lowH}
              width={barW}
              height={lowH}
              fill={d.active ? "#507DBC" : "transparent"}
              stroke="#DAE3E5"
              strokeOpacity={d.active ? 1 : 0.35}
              strokeWidth="1.5"
            />
            {/* High bar: hatched Powder Blue */}
            <rect
              x={cx + 3}
              y={padT + innerH - highH}
              width={barW}
              height={highH}
              fill={d.active ? `url(#${patternId})` : "transparent"}
              stroke="#A1C6EA"
              strokeOpacity={d.active ? 1 : 0.35}
              strokeWidth="1.5"
            />
            <text
              x={cx}
              y={h - 8}
              textAnchor="middle"
              fill="#DAE3E5"
              fillOpacity={d.active ? 1 : 0.55}
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function MiniSparkline({
  series,
  symbol,
}: {
  series: number[];
  symbol: string;
}) {
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = Math.max(1, max - min);
  const w = 96;
  const h = 28;
  const pts = series
    .map((v, i) => {
      const x = (i / Math.max(1, series.length - 1)) * (w - 4) + 2;
      const y = h - 4 - ((v - min) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-24 h-7 shrink-0 block"
      role="img"
      aria-label={`${symbol} recent price trend sparkline`}
    >
      <desc>Illustrative 12-point neutral price trend for {symbol}.</desc>
      <polyline
        points={pts}
        fill="none"
        stroke="#04080F"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect
        x={w - 6}
        y={
          h -
          4 -
          ((series[series.length - 1] - min) / span) * (h - 8) -
          2.5
        }
        width="5"
        height="5"
        fill="#507DBC"
        stroke="#04080F"
        strokeWidth="1"
      />
    </svg>
  );
}

export function StockPriceChart({
  series,
  symbol,
}: {
  series: number[];
  symbol: string;
}) {
  const uid = useId();
  const patternId = `stock-hatch-${uid}`;
  const min = Math.min(...series) * 0.98;
  const max = Math.max(...series) * 1.01;
  const span = Math.max(1, max - min);

  const w = 640;
  const h = 180;
  const padL = 56;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const coords = series.map((v, i) => {
    const x = padL + (i / Math.max(1, series.length - 1)) * innerW;
    const y = padT + innerH - ((v - min) / span) * innerH;
    return { x, y, v };
  });

  const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPts = `${padL},${padT + innerH} ${linePts} ${padL + innerW},${padT + innerH}`;
  const labels = ["12w", "9w", "6w", "3w", "Now"];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto block"
      role="img"
      aria-label={`${symbol} illustrative 12-week price chart`}
    >
      <desc>
        Neutral price history chart for {symbol} ranging from{" "}
        {formatINR(Math.min(...series))} to {formatINR(Math.max(...series))}.
      </desc>
      <defs>
        <pattern
          id={patternId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#507DBC" strokeWidth="1.5" strokeOpacity="0.35" />
        </pattern>
      </defs>

      {[0, 0.5, 1].map((t) => {
        const y = padT + innerH * (1 - t);
        const val = min + span * t;
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="#5E7896"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={y + 4}
              textAnchor="end"
              fill="#1E2D45"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatINR(val)}
            </text>
          </g>
        );
      })}

      <polygon points={areaPts} fill={`url(#${patternId})`} />
      <polyline
        points={linePts}
        fill="none"
        stroke="#04080F"
        strokeWidth="2.5"
      />
      {coords.map((c, idx) =>
        idx % 3 === 0 || idx === coords.length - 1 ? (
          <rect
            key={idx}
            x={c.x - 3}
            y={c.y - 3}
            width="6"
            height="6"
            fill="#507DBC"
            stroke="#04080F"
            strokeWidth="1"
          />
        ) : null
      )}

      {labels.map((lbl, idx) => {
        const x = padL + (idx / (labels.length - 1)) * innerW;
        return (
          <text
            key={lbl}
            x={x}
            y={h - 6}
            textAnchor="middle"
            fill="#1E2D45"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
          >
            {lbl}
          </text>
        );
      })}
    </svg>
  );
}

export function CumulativeEarningsAreaChart({
  earnedToDate,
  projectedTotal,
  tenureDays,
  symbol,
}: {
  earnedToDate: number;
  projectedTotal: number;
  tenureDays: number;
  symbol: string;
}) {
  const uid = useId();
  const patternId = `earn-hatch-${uid}`;
  const w = 320;
  const h = 88;
  const padL = 42;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(projectedTotal, earnedToDate, 10);

  const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const x = padL + t * innerW;
    const val = projectedTotal * t;
    const y = padT + innerH - (val / maxVal) * innerH;
    return { x, y, t };
  });

  const lineStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const areaStr = `${padL},${padT + innerH} ${lineStr} ${padL + innerW},${padT + innerH}`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto block"
      role="img"
      aria-label={`Cumulative earnings area chart for ${symbol} over ${tenureDays} days`}
    >
      <desc>
        Neutral cumulative fee accrual area chart for {symbol}, projected up to{" "}
        {formatINR(projectedTotal)}.
      </desc>
      <defs>
        <pattern
          id={patternId}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="#507DBC" strokeWidth="1.5" strokeOpacity="0.4" />
        </pattern>
      </defs>
      <line
        x1={padL}
        y1={padT + innerH}
        x2={w - padR}
        y2={padT + innerH}
        stroke="#04080F"
        strokeWidth="1.5"
      />
      <text
        x={padL - 6}
        y={padT + 8}
        textAnchor="end"
        fill="#1E2D45"
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
      >
        {formatINR(maxVal)}
      </text>
      <text
        x={padL - 6}
        y={padT + innerH}
        textAnchor="end"
        fill="#1E2D45"
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
      >
        ₹0
      </text>
      <polygon points={areaStr} fill={`url(#${patternId})`} />
      <polyline points={lineStr} fill="none" stroke="#04080F" strokeWidth="2" />
      <text
        x={padL}
        y={h - 4}
        textAnchor="start"
        fill="#1E2D45"
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
      >
        Start
      </text>
      <text
        x={w - padR}
        y={h - 4}
        textAnchor="end"
        fill="#1E2D45"
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
      >
        Day {tenureDays}
      </text>
    </svg>
  );
}

export function EmptyStateSquareArt({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 120 72"
      className="w-[120px] h-[72px] block"
      role="img"
      aria-label={label}
    >
      <desc>Geometric square-block ledger illustration for empty state.</desc>
      <rect x="2" y="2" width="116" height="68" fill="#DAE3E5" stroke="#04080F" strokeWidth="2" />
      <rect x="14" y="14" width="24" height="24" fill="#BBD1EA" stroke="#04080F" strokeWidth="2" />
      <rect x="48" y="14" width="24" height="24" fill="#507DBC" stroke="#04080F" strokeWidth="2" />
      <rect x="82" y="14" width="24" height="24" fill="#A1C6EA" stroke="#04080F" strokeWidth="2" />
      <rect x="14" y="46" width="92" height="10" fill="#BBD1EA" stroke="#04080F" strokeWidth="1.5" />
    </svg>
  );
}
