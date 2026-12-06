import { formatINRRange, formatTime } from "./format";

export interface EstimateResult {
  low: number;
  high: number;
  mid: number;
  formattedRange: string;
  timestamp: string;
}

/**
 * Pure earnings estimator (PRD Appendix):
 * Estimated earnings = quantity × current price × annualised fee % × (tenure days / 365)
 * Returned as a low–high range with a timestamp.
 */
export function estimateEarnings(
  qty: number,
  price: number,
  feeBandPct: [number, number],
  tenureDays: number,
  now: Date = new Date()
): EstimateResult {
  const safeQty = Math.max(0, qty);
  const safeDays = Math.max(1, tenureDays);
  const [lowFee, highFee] = feeBandPct;

  const low = safeQty * price * (lowFee / 100) * (safeDays / 365);
  const high = safeQty * price * (highFee / 100) * (safeDays / 365);
  const mid = (low + high) / 2;

  return {
    low: Math.round(low),
    high: Math.round(high),
    mid: Math.round(mid),
    formattedRange: formatINRRange(low, high),
    timestamp: `As of ${formatTime(now)} today`,
  };
}
