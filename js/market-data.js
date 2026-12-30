// The invented street, the invented wholesalers and what they trade.
// Every name, quantity and price here is made up for the demonstration.
// Money is in whole pence.

/** What the giant can buy. One giant buys one thing. */
export const PRODUCTS = {
  cups: { id: "cups", name: "Paper cups", unit: "case", unitDetail: "case of 1,000 paper cups" },
  oat: { id: "oat", name: "Oat milk", unit: "case", unitDetail: "case of 12 one-litre cartons" },
  flour: { id: "flour", name: "Strong flour", unit: "sack", unitDetail: "16 kg sack" },
};

/** The three desks. "list" is what a shop pays when it phones alone. */
export const SUPPLIERS = {
  harrow: {
    id: "harrow", name: "Harrow & Pike", manner: "Big, slow and proud of its list price",
    list: { cups: 7100, oat: 2290, flour: 2180 }, maxCut: 0.46, half: 48, give: 0.36, drop: 450,
  },
  tidewell: {
    id: "tidewell", name: "Tidewell Trade", manner: "Quick to move, charges more per drop",
    list: { cups: 6900, oat: 2350, flour: 2090 }, maxCut: 0.43, half: 34, give: 0.52, drop: 900,
  },
  larkmoor: {
    id: "larkmoor", name: "Larkmoor Stores", manner: "Small, friendly, close to its limit",
    list: { cups: 6600, oat: 2160, flour: 2010 }, maxCut: 0.36, half: 26, give: 0.44, drop: 600,
  },
};

/**
 * The street. need: units a month. pays: pence a unit today. A shop's price is sealed:
 * no agent, desk or neighbour is shown it.
 */
export const SHOPS = [
  { id: "s1", name: "Mabel's", kind: "café", need: { cups: 6, oat: 14, flour: 4 }, pays: { cups: 6700, oat: 2210, flour: 2060 } },
  { id: "s2", name: "Crumb Lane", kind: "bakery", need: { cups: 3, oat: 5, flour: 38 }, pays: { cups: 6950, oat: 2300, flour: 1690 } },
  { id: "s3", name: "Two Spoons", kind: "café", need: { cups: 8, oat: 16, flour: 3 }, pays: { cups: 6500, oat: 2150, flour: 2120 } },
  { id: "s4", name: "The Late Page", kind: "bookshop café", need: { cups: 2, oat: 6, flour: 1 }, pays: { cups: 7100, oat: 2290, flour: 1890 } },
  { id: "s5", name: "Oya", kind: "breakfast bar", need: { cups: 7, oat: 9, flour: 12 }, pays: { cups: 6600, oat: 2240, flour: 1980 } },
  { id: "s6", name: "Pedal Stop", kind: "bike café", need: { cups: 5, oat: 11, flour: 2 }, pays: { cups: 6800, oat: 2200, flour: 2150 } },
  { id: "s7", name: "Saffron Hatch", kind: "takeaway", need: { cups: 4, oat: 2, flour: 16 }, pays: { cups: 6750, oat: 1980, flour: 1940 } },
  { id: "s8", name: "Nonna Pia", kind: "pizzeria", need: { cups: 1, oat: 1, flour: 44 }, pays: { cups: 5200, oat: 1890, flour: 1610 } },
  { id: "s9", name: "Kettle & Key", kind: "tea room", need: { cups: 3, oat: 8, flour: 6 }, pays: { cups: 6900, oat: 2260, flour: 2070 } },
  { id: "s10", name: "Bright Side", kind: "juice bar", need: { cups: 12, oat: 7, flour: 1 }, pays: { cups: 6300, oat: 2180, flour: 1790 } },
  { id: "s11", name: "Field Day", kind: "deli", need: { cups: 5, oat: 6, flour: 9 }, pays: { cups: 6700, oat: 2250, flour: 2000 } },
  { id: "s12", name: "Morning Shift", kind: "coffee van", need: { cups: 15, oat: 20, flour: 1 }, pays: { cups: 4450, oat: 2050, flour: 2090 } },
  { id: "s13", name: "Simit Corner", kind: "bakery", need: { cups: 4, oat: 4, flour: 31 }, pays: { cups: 6850, oat: 2270, flour: 1720 } },
  { id: "s14", name: "Hush", kind: "cinema bar", need: { cups: 9, oat: 3, flour: 2 }, pays: { cups: 6450, oat: 2230, flour: 2110 } },
];

/** The giant's own keep: this share of what it saves a shop, and nothing otherwise. */
export const GIANT_SHARE = 0.08;
/** The giant lives this long. Each offer it makes uses SECONDS_PER_OFFER of it. */
export const LIFE_SECONDS = 60;
export const SECONDS_PER_OFFER = 5;
