// pricing-core.js - the money arithmetic the Dead Hand app and getdeadhand.com share.
//
// ONE FILE, TWO COPIES, THE SAME BYTES.
//
//   C:\deadhand-app\src\pricing-core.js      (the app)
//   C:\getdeadhand\src\lib\pricing-core.js   (the site)
//
// A shop that works a number out on the site and then signs up has to see the same number
// in the app, to the cent, or it stops trusting both. So the rounding, the money format and
// the margin division live here once, and each repo carries a test (pricing-core.cases.json)
// that runs the same inputs and checks this file's fingerprint. Change this file in one repo
// without the other and that repo's test fails until the two match again.
//
// Rules for this file: no imports, no DOM, no dates, no storage. Numbers in, numbers out.
// Nothing from The Book lives here: no jobs, no hours, no parts.

// ---------- shared with the app (moved from src/pricing.js, unchanged) ----------

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function money(v, dec = 2) {
  const n = Number(v) || 0;
  const neg = n < 0;
  const abs = Math.abs(n);
  const s =
    dec === 0
      ? Math.round(abs).toLocaleString('en-US')
      : abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (neg ? '-' : '') + '$' + s;
}

// The price that leaves a MARGIN of m percent: cost divided by (1 - m). This is how the app
// prices every part.
export function calcSell(cost, m) {
  if (!cost || cost <= 0) return 0;
  if (!m || m <= 0) return cost;
  if (m >= 100) return cost;
  return round2(cost / (1 - m / 100));
}

// ---------- markup against margin ----------

// Percentages are shown to one decimal: a 40% markup is a 28.6% margin.
export function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

// The price when a percent is ADDED ON TOP of cost. What most shops mean by "I add 40%".
export function sellAtMarkup(cost, pct) {
  if (!cost || cost <= 0) return 0;
  if (!pct || pct <= 0) return cost;
  return round2(cost * (1 + pct / 100));
}

// The margin a markup really leaves, and the markup a margin really needs.
export function marginOfMarkup(pct) {
  const p = Number(pct) || 0;
  if (p <= 0) return 0;
  return round1((p / (100 + p)) * 100);
}

export function markupForMargin(pct) {
  const p = Number(pct) || 0;
  if (p <= 0) return 0;
  if (p >= 100) return null; // a sale cannot be all profit: there is a cost inside the price
  return round1((p / (100 - p)) * 100);
}

// One percent, read both ways, on one part.
export function markupVsMargin({ cost, pct }) {
  const c = Number(cost) || 0;
  const p = Number(pct) || 0;
  if (c <= 0 || p <= 0) return null;
  const priceAtMarkup = sellAtMarkup(c, p);
  const out = {
    priceAtMarkup,
    profitAtMarkup: round2(priceAtMarkup - c),
    realMarginPct: marginOfMarkup(p),
    priceAtMargin: null,
    profitAtMargin: null,
    markupNeededPct: null,
    shortPerSale: null,
  };
  if (p < 100) {
    out.priceAtMargin = calcSell(c, p);
    out.profitAtMargin = round2(out.priceAtMargin - c);
    out.markupNeededPct = markupForMargin(p);
    out.shortPerSale = round2(out.priceAtMargin - priceAtMarkup);
  }
  return out;
}

// ---------- what an hour costs ----------

// A working year, in weeks. Stated on the page wherever this is used.
export const WORK_WEEKS = 50;

// Three lines, the way the shop-rate article builds them:
//   labor cost an hour  = wage, plus payroll taxes and workers' comp on it, plus benefits
//                         spread over the hours worked
//   overhead an hour    = a year of running costs, plus the pay for hours worked and not
//                         billed, over the hours that are billed
//   cost per hour       = the two added together
// Overhead is taken as cost per hour less labor per hour, so the three lines on the screen
// always add up to the cent.
export function costPerHour({ wage, burdenPct, benefitsMonth, hoursWorkedWeek, hoursBilledWeek, overheadMonth }) {
  const w = Number(wage) || 0;
  const b = Math.max(0, Number(burdenPct) || 0);
  const ben = Math.max(0, Number(benefitsMonth) || 0);
  const hw = Number(hoursWorkedWeek) || 0;
  const hb = Number(hoursBilledWeek) || 0;
  const oh = Math.max(0, Number(overheadMonth) || 0);
  if (w <= 0 || hw <= 0 || hb <= 0 || hb > hw) return null;
  const worked = hw * WORK_WEEKS;
  const billed = hb * WORK_WEEKS;
  const laborYear = w * (1 + b / 100) * worked + ben * 12;
  const laborPerHour = round2(laborYear / worked);
  const cost = round2((laborYear + oh * 12) / billed);
  return {
    laborPerHour,
    overheadPerHour: round2(cost - laborPerHour),
    costPerHour: cost,
    unbilledHoursYear: worked - billed,
  };
}

// ---------- does the trip fee cover the truck roll ----------

// A truck roll is the time a call takes before any paid work starts: the drive there and
// back, and the time on site looking at it and writing the price. It is charged at the cost
// per hour above, which already has the truck, the fuel and the insurance inside it.
export function serviceCall({ costPerHour: cph, driveMin, onSiteMin, tripFee, callsPerWeek }) {
  const c = Number(cph) || 0;
  const mins = Math.max(0, Number(driveMin) || 0) + Math.max(0, Number(onSiteMin) || 0);
  const fee = Math.max(0, Number(tripFee) || 0);
  const calls = Math.max(0, Number(callsPerWeek) || 0);
  if (c <= 0 || mins <= 0) return null;
  const rollCost = round2(c * (mins / 60));
  if (rollCost <= 0) return null;
  const shortPerCall = round2(rollCost - fee);
  return {
    rollCost,
    coveredPct: Math.round((fee / rollCost) * 100),
    shortPerCall,
    shortPerWeek: round2(shortPerCall * calls),
  };
}
