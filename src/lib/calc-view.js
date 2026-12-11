// What each free calculator shows, worked out from pricing-core.js.
//
// Used twice: by Calculator.astro at build time, so the answer for the default numbers is in
// the page before any script runs, and by the same component's script in the browser, so the
// answer follows what the shop types. One function for both, so the two cannot disagree.
//
// The hand-off sentence under each result was checked against the app on 2026-12-10
// (HANDOFF_LOG). It says only what the app does. Change one and check it again.

import { money, markupVsMargin, costPerHour, serviceCall } from "./pricing-core.js";

const APP = "https://dead-hand.app";
const DASH = "\u2014";
const pct = (n) => String(n) + "%";
const whole = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");

function defaultsOf(fields) {
  const d = {};
  fields.forEach((f) => { d[f.key] = f.value; });
  return d;
}

const markupFields = [
  { key: "cost", label: "What the part costs you", prefix: "$", value: 100 },
  { key: "pct", label: "The percent you add", suffix: "%", value: 40 },
];

const laborFields = [
  { key: "wage", label: "Hourly wage", prefix: "$", value: 36 },
  { key: "burdenPct", label: "Payroll taxes and workers' comp", suffix: "%", value: 15 },
  { key: "benefitsMonth", label: "Benefits a month", prefix: "$", value: 600 },
  { key: "overheadMonth", label: "Running costs a month", prefix: "$", value: 6500,
    help: { text: "For one truck and tech: fuel, insurance, phone, software, rent." } },
  { key: "hoursWorkedWeek", label: "Hours worked a week", value: 40 },
  { key: "hoursBilledWeek", label: "Hours billed a week", value: 24,
    help: { text: "Hours a customer pays for." } },
];

const serviceFields = [
  { key: "costPerHour", label: "Your cost per hour", prefix: "$", value: 140,
    help: { text: "Don't know it? ", link: { href: "/the-markup/shop-rate/#calculator", text: "The cost per hour calculator works it out." } } },
  { key: "tripFee", label: "Your trip fee", prefix: "$", value: 95 },
  { key: "driveMin", label: "Drive there and back, in minutes", value: 30 },
  { key: "onSiteMin", label: "Minutes on site before paid work starts", value: 30 },
  { key: "callsPerWeek", label: "Service calls a week", value: 8 },
];

export const CALCS = {
  markup: {
    title: "Markup vs. margin calculator",
    fields: markupFields,
    defaults: defaultsOf(markupFields),
    link: { href: APP + "/demo?src=calc-markup", text: "See it price a job" },
    view(v) {
      const r = markupVsMargin({ cost: v.cost, pct: v.pct });
      const p = Number(v.pct) || 0;
      const ok = !!r;
      const both = ok && r.priceAtMargin != null;
      return {
        rows: [
          { k: "Price when you add it on top", v: ok ? money(r.priceAtMarkup) : DASH },
          { k: "Profit in that price", v: ok ? money(r.profitAtMarkup) : DASH },
          { k: "Your real margin", v: ok ? pct(r.realMarginPct) : DASH, tot: true },
          { k: both ? "Price for a real " + pct(p) + " margin" : "Price for a real margin", v: both ? money(r.priceAtMargin) : DASH },
          { k: "Short on every sale", v: both ? money(r.shortPerSale) : DASH },
          { k: "Markup it takes to get there", v: both ? pct(r.markupNeededPct) : DASH },
        ],
        note: !ok
          ? "Put in a cost and a percent, both above zero."
          : !both
            ? "At 100% or more, this can only be a markup. A margin always stays under 100%."
            : "",
        // Only when the percent could have been meant as a margin. Nobody thought they
        // were making 120%.
        handoff: both
          ? "You're making " + pct(r.realMarginPct) + " margin, not the " + pct(p) + " you thought. Dead Hand prices your parts at the margin you set."
          : "",
      };
    },
  },

  labor: {
    title: "Cost per hour calculator",
    fields: laborFields,
    defaults: defaultsOf(laborFields),
    link: { href: APP + "/?src=calc-burden", text: "Get Dead Hand" },
    view(v) {
      const r = costPerHour(v);
      const ok = !!r;
      const over = (Number(v.hoursBilledWeek) || 0) > (Number(v.hoursWorkedWeek) || 0);
      return {
        rows: [
          { k: "Labor cost / hr", v: ok ? money(r.laborPerHour) : DASH },
          { k: "+ Overhead / hr", v: ok ? money(r.overheadPerHour) : DASH },
          { k: "Your cost per hour", v: ok ? money(r.costPerHour) : DASH, tot: true },
          { k: "Hours a year worked and not billed", v: ok ? whole(r.unbilledHoursYear) : DASH },
        ],
        note: ok
          ? ""
          : over
            ? "Hours billed cannot be more than hours worked."
            : "Put in a wage and the hours, all above zero.",
        handoff: ok
          ? "Your cost is " + money(r.costPerHour) + " an hour. Enter it in Dead Hand as \"Your cost per hour\" and it shows what each of your rates clears over it."
          : "",
      };
    },
  },

  service: {
    title: "Service call break-even calculator",
    fields: serviceFields,
    defaults: defaultsOf(serviceFields),
    link: { href: APP + "/demo?src=calc-service-call", text: "See it price a job" },
    view(v) {
      const r = serviceCall(v);
      const ok = !!r;
      const calls = whole(v.callsPerWeek);
      const covered = ok && r.shortPerCall <= 0;
      return {
        rows: [
          { k: "What the truck roll costs you", v: ok ? money(r.rollCost) : DASH },
          { k: "Your trip fee covers", v: ok ? pct(r.coveredPct) : DASH, tot: true },
          { k: covered ? "Left over on every call" : "Short on every call", v: ok ? money(Math.abs(r.shortPerCall)) : DASH },
          { k: (covered ? "Left over a week, at " : "Short a week, at ") + calls + " calls", v: ok ? money(Math.abs(r.shortPerWeek)) : DASH },
        ],
        note: ok ? "" : "Put in your cost per hour and the minutes a call takes, above zero.",
        handoff: ok
          ? "Your trip fee covers " + pct(r.coveredPct) + " of a truck roll. Dead Hand can bill the first hour at your service-call rate, so the trip is built into the price."
          : "",
      };
    },
  },
};
