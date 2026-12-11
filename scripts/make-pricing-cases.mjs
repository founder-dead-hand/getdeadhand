// Writes test/pricing-core.cases.json from src/lib/pricing-core.js.
//
// Run it only after a deliberate change to pricing-core.js, read the diff of the table like
// any other change to a price, and carry BOTH files to the other repo:
//
//   node scripts/make-pricing-cases.mjs
//
// The inputs are listed here; the answers come from the file. A test in each repo then holds
// the file to the table and to its fingerprint.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as core from "../src/lib/pricing-core.js";

const ROOT = path.join(import.meta.dirname, "..");
const CORE = path.join(ROOT, "src", "lib", "pricing-core.js");

const inputs = [
  ["round2", [1.005]], ["round2", [2.675]], ["round2", [0.30000000000000004]], ["round2", [-1.555]],
  ["round2", ["12.345"]], ["round2", [null]], ["round2", [166.66666666666669]],
  ["money", [1234.5]], ["money", [-5]], ["money", [0]], ["money", [2211.52]], ["money", [1999.999]], ["money", [1234.5, 0]],
  ["calcSell", [100, 40]], ["calcSell", [200, 40]], ["calcSell", [25, 50]], ["calcSell", [150, 45]],
  ["calcSell", [1999, 40]], ["calcSell", [12, 40]], ["calcSell", [0, 40]], ["calcSell", [100, 0]], ["calcSell", [100, 100]],
  ["sellAtMarkup", [100, 40]], ["sellAtMarkup", [12, 40]], ["sellAtMarkup", [19.99, 33]], ["sellAtMarkup", [0, 40]], ["sellAtMarkup", [100, 0]],
  ["marginOfMarkup", [20]], ["marginOfMarkup", [30]], ["marginOfMarkup", [40]], ["marginOfMarkup", [50]], ["marginOfMarkup", [66.7]], ["marginOfMarkup", [100]],
  ["markupForMargin", [40]], ["markupForMargin", [50]], ["markupForMargin", [35]], ["markupForMargin", [100]],
  ["markupVsMargin", [{ cost: 100, pct: 40 }]], ["markupVsMargin", [{ cost: 12, pct: 40 }]],
  ["markupVsMargin", [{ cost: 847.63, pct: 35 }]], ["markupVsMargin", [{ cost: 100, pct: 120 }]], ["markupVsMargin", [{ cost: 0, pct: 40 }]],
  ["costPerHour", [{ wage: 36, burdenPct: 15, benefitsMonth: 600, hoursWorkedWeek: 40, hoursBilledWeek: 24, overheadMonth: 6500 }]],
  ["costPerHour", [{ wage: 30, burdenPct: 12, benefitsMonth: 0, hoursWorkedWeek: 45, hoursBilledWeek: 30, overheadMonth: 4000 }]],
  ["costPerHour", [{ wage: 41.17, burdenPct: 13.7, benefitsMonth: 455, hoursWorkedWeek: 44, hoursBilledWeek: 19.5, overheadMonth: 5210 }]],
  ["costPerHour", [{ wage: 36, burdenPct: 15, benefitsMonth: 600, hoursWorkedWeek: 24, hoursBilledWeek: 40, overheadMonth: 6500 }]],
  ["serviceCall", [{ costPerHour: 140, driveMin: 30, onSiteMin: 30, tripFee: 95, callsPerWeek: 8 }]],
  ["serviceCall", [{ costPerHour: 140, driveMin: 30, onSiteMin: 30, tripFee: 150, callsPerWeek: 8 }]],
  ["serviceCall", [{ costPerHour: 113.49, driveMin: 40, onSiteMin: 25, tripFee: 75, callsPerWeek: 11 }]],
  ["serviceCall", [{ costPerHour: 140, driveMin: 0, onSiteMin: 0, tripFee: 95, callsPerWeek: 8 }]],
];

const cases = inputs.map(([fn, args]) => ({ fn, args, expect: core[fn](...args) }));
const sha256 = crypto.createHash("sha256").update(fs.readFileSync(CORE)).digest("hex");
const out = { note: "Made by scripts/make-pricing-cases.mjs from pricing-core.js. Identical in the app repo and the site repo.", sha256, cases };
fs.writeFileSync(path.join(ROOT, "test", "pricing-core.cases.json"), JSON.stringify(out, null, 1) + "\n");
console.log(cases.length + " cases, sha256 " + sha256);
