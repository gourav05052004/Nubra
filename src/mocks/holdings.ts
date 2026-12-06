export interface Holding {
  symbol: string;
  name: string;
  totalQty: number;
  pledgedQty: number;
  price: number;
  lotSize: number;
  eligible: boolean;
  ineligibleReason?: string;
  feeBandPct: [number, number]; // [low%, high%] annualised illustrative
  marketFeePct: number; // recommended default
  demandLabel: "High demand" | "Moderate demand" | "Not eligible";
  idleDays: number;
  priceSeries: number[]; // 12-point illustrative price series
}

export const TENURE_OPTIONS = [
  { months: 1, days: 30, label: "1 month", recommended: false, series: "SLB-JAN27" },
  { months: 2, days: 60, label: "2 months", recommended: false, series: "SLB-FEB27" },
  { months: 3, days: 90, label: "3 months", recommended: true, series: "SLB-MAR27" },
] as const;

export const INITIAL_HOLDINGS: Holding[] = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Ltd",
    totalQty: 100,
    pledgedQty: 12, // 88 free; trying 100 triggers F1 naturally
    price: 2950,
    lotSize: 1,
    eligible: true,
    feeBandPct: [1.5, 2.2],
    marketFeePct: 1.8,
    demandLabel: "High demand",
    idleDays: 214,
    priceSeries: [2790, 2815, 2805, 2840, 2860, 2850, 2890, 2910, 2905, 2930, 2940, 2950],
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services Ltd",
    totalQty: 50,
    pledgedQty: 0,
    price: 4120,
    lotSize: 1,
    eligible: false,
    ineligibleReason:
      "Not in the exchange SLBM eligible list for the current series.",
    feeBandPct: [0, 0],
    marketFeePct: 0,
    demandLabel: "Not eligible",
    idleDays: 162,
    priceSeries: [3980, 4010, 4040, 4020, 4065, 4090, 4075, 4100, 4095, 4110, 4130, 4120],
  },
  {
    symbol: "INFY",
    name: "Infosys Ltd",
    totalQty: 120,
    pledgedQty: 0,
    price: 1840,
    lotSize: 1,
    eligible: true,
    feeBandPct: [1.2, 1.8],
    marketFeePct: 1.5,
    demandLabel: "Moderate demand",
    idleDays: 310,
    priceSeries: [1720, 1745, 1735, 1760, 1785, 1775, 1800, 1815, 1810, 1825, 1830, 1840],
  },
  {
    symbol: "HDFCBANK",
    name: "HDFC Bank Ltd",
    totalQty: 80,
    pledgedQty: 0,
    price: 1720,
    lotSize: 1,
    eligible: true,
    feeBandPct: [1.3, 1.9],
    marketFeePct: 1.6,
    demandLabel: "High demand",
    idleDays: 185,
    priceSeries: [1630, 1645, 1655, 1650, 1670, 1685, 1690, 1705, 1700, 1710, 1715, 1720],
  },
  {
    symbol: "ITC",
    name: "ITC Ltd",
    totalQty: 500,
    pledgedQty: 0,
    price: 485,
    lotSize: 100, // demonstrates lot rounding
    eligible: true,
    feeBandPct: [1.4, 2.1],
    marketFeePct: 1.7,
    demandLabel: "Moderate demand",
    idleDays: 420,
    priceSeries: [458, 462, 460, 466, 470, 469, 473, 477, 476, 480, 482, 485],
  },
];
