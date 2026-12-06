export interface Holding {
  symbol: string;
  name: string;
  totalQty: number;
  pledgedQty: number;
  reservedQty: number; // Shares locked in open/pending/checking/unmatched orders
  lentQty: number;     // Shares actively lent (Matched / Active / Recalled)
  availableQty: number; // totalQty - pledgedQty - reservedQty - lentQty
  price: number;
  lotSize: number; // Permitted NSE SLBS lot size = 1 [VERIFY]
  eligible: boolean;
  ineligibleReason?: string;
  feePerShareBand: [number, number]; // [low, high] in ₹ per share for base 3m series [VERIFY]
  marketFeePerShare: number;         // Recommended ₹ per share for base 3m series [VERIFY]
  demandLabel: "High demand" | "Moderate demand" | "Not eligible";
  idleDays: number;
  priceSeries: number[]; // 12-point illustrative price series
}

export interface SlbsSeriesOption {
  code: "SLBS-JAN27" | "SLBS-FEB27" | "SLBS-MAR27";
  months: 1 | 2 | 3;
  daysToExpiry: number;
  label: string;
  reverseLegDate: string; // Fixed monthly series reverse-leg expiry [VERIFY]
  feeScale: number;       // Scales base series ₹/share fee for shorter series [VERIFY]
  recommended: boolean;
}

export const TENURE_OPTIONS: readonly SlbsSeriesOption[] = [
  {
    code: "SLBS-JAN27",
    months: 1,
    daysToExpiry: 30,
    label: "Jan 2027 series",
    reverseLegDate: "05 Jan 2027",
    feeScale: 0.4,
    recommended: false,
  },
  {
    code: "SLBS-FEB27",
    months: 2,
    daysToExpiry: 58,
    label: "Feb 2027 series",
    reverseLegDate: "02 Feb 2027",
    feeScale: 0.7,
    recommended: false,
  },
  {
    code: "SLBS-MAR27",
    months: 3,
    daysToExpiry: 86,
    label: "Mar 2027 series",
    reverseLegDate: "02 Mar 2027",
    feeScale: 1.0,
    recommended: true,
  },
];

export const INITIAL_HOLDINGS: Holding[] = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Ltd",
    totalQty: 100,
    pledgedQty: 12,
    reservedQty: 0,
    lentQty: 0,
    availableQty: 88,
    price: 2950,
    lotSize: 1,
    eligible: true,
    feePerShareBand: [11, 16],
    marketFeePerShare: 13,
    demandLabel: "High demand",
    idleDays: 214,
    priceSeries: [2790, 2815, 2805, 2840, 2860, 2850, 2890, 2910, 2905, 2930, 2940, 2950],
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services Ltd",
    totalQty: 50,
    pledgedQty: 0,
    reservedQty: 0,
    lentQty: 0,
    availableQty: 50,
    price: 4120,
    lotSize: 1,
    eligible: false,
    ineligibleReason:
      "Not in the exchange SLBS eligible list for the current series.",
    feePerShareBand: [0, 0],
    marketFeePerShare: 0,
    demandLabel: "Not eligible",
    idleDays: 162,
    priceSeries: [3980, 4010, 4040, 4020, 4065, 4090, 4075, 4100, 4095, 4110, 4130, 4120],
  },
  {
    symbol: "INFY",
    name: "Infosys Ltd",
    totalQty: 120,
    pledgedQty: 0,
    reservedQty: 0,
    lentQty: 0,
    availableQty: 120,
    price: 1840,
    lotSize: 1,
    eligible: true,
    feePerShareBand: [6, 9],
    marketFeePerShare: 7,
    demandLabel: "Moderate demand",
    idleDays: 310,
    priceSeries: [1720, 1745, 1735, 1760, 1785, 1775, 1800, 1815, 1810, 1825, 1830, 1840],
  },
  {
    symbol: "HDFCBANK",
    name: "HDFC Bank Ltd",
    totalQty: 80,
    pledgedQty: 0,
    reservedQty: 0,
    lentQty: 0,
    availableQty: 80,
    price: 1720,
    lotSize: 1,
    eligible: true,
    feePerShareBand: [6, 9],
    marketFeePerShare: 7,
    demandLabel: "High demand",
    idleDays: 185,
    priceSeries: [1630, 1645, 1655, 1650, 1670, 1685, 1690, 1705, 1700, 1710, 1715, 1720],
  },
  {
    symbol: "ITC",
    name: "ITC Ltd",
    totalQty: 500,
    pledgedQty: 0,
    reservedQty: 0,
    lentQty: 0,
    availableQty: 500,
    price: 485,
    lotSize: 1, // Aligned with NSE SLBS lot size = 1 [VERIFY]
    eligible: true,
    feePerShareBand: [2, 3],
    marketFeePerShare: 2.5,
    demandLabel: "Moderate demand",
    idleDays: 420,
    priceSeries: [458, 462, 460, 466, 470, 469, 473, 477, 476, 480, 482, 485],
  },
];
