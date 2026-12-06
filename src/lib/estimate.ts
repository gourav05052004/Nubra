import { formatINRRange, formatTime } from "./format";

export interface EstimateResult {
  low: number;
  high: number;
  mid: number;
  grossLow: number;
  grossHigh: number;
  chargesNote: string;
  formattedRange: string;
  timestamp: string;
}

/**
 * Pure SLBS per-share earnings estimator (mock/illustrative):
 * Gross lending fee = quantity × ₹ per-share lending fee (for selected series)
 * Returned as a low–high gross range with a timestamp and explicit charges notice.
 */
export function estimateEarnings(
  qty: number,
  feePerShareBand: [number, number],
  feeScale = 1,
  now: Date = new Date()
): EstimateResult {
  const safeQty = Math.max(0, Math.floor(qty));
  const safeScale = Math.max(0.1, feeScale);
  const [lowFee, highFee] = feePerShareBand;

  const grossLow = Math.round(safeQty * lowFee * safeScale);
  const grossHigh = Math.round(safeQty * highFee * safeScale);
  const mid = Math.round((grossLow + grossHigh) / 2);

  return {
    low: grossLow,
    high: grossHigh,
    mid,
    grossLow,
    grossHigh,
    chargesNote:
      "Gross lending fee before brokerage, exchange, clearing, DP & GST charges (subject to confirmation).",
    formattedRange: formatINRRange(grossLow, grossHigh),
    timestamp: `As of ${formatTime(now)} today`,
  };
}

export function getSeriesFeeBand(
  baseBand: [number, number],
  feeScale: number
): [number, number] {
  return [
    Number((baseBand[0] * feeScale).toFixed(1)),
    Number((baseBand[1] * feeScale).toFixed(1)),
  ];
}

export function getSeriesMarketFee(baseFee: number, feeScale: number): number {
  return Number((baseFee * feeScale).toFixed(1));
}
