// The shared pricing file gives the answers in the table, and is the file the app has.
//
// src/lib/pricing-core.js and test/pricing-core.cases.json exist, byte for byte, in two repos:
// this one and the app's. The table names the file's fingerprint. If the file is changed here
// and not there (or the other way round), the fingerprint in one repo stops matching and that
// repo's test fails. The fix is always the same: make the two copies identical again, then
// regenerate the table from the file and carry both across.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as core from "../src/lib/pricing-core.js";

const ROOT = path.join(import.meta.dirname, "..");
const CORE = path.join(ROOT, "src", "lib", "pricing-core.js");
const table = JSON.parse(fs.readFileSync(path.join(ROOT, "test", "pricing-core.cases.json"), "utf8"));

test("the shared pricing file is the same file the app has", () => {
  const bytes = fs.readFileSync(CORE);
  assert.ok(!bytes.includes(13), "LF line endings only, or the fingerprint differs by machine");
  assert.ok(bytes.every((b) => b < 128), "ASCII only");
  const sha = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(sha, table.sha256, "pricing-core.js no longer matches the fingerprint in the table");
});

test("the shared pricing file imports nothing and touches nothing", () => {
  const src = fs.readFileSync(CORE, "utf8");
  assert.doesNotMatch(src, /^\s*import\s/m);
  assert.doesNotMatch(src, /\b(document|window|localStorage|fetch|Date)\b/);
});

test("the table is not empty", () => {
  assert.ok(table.cases.length >= 40);
});

for (const c of table.cases) {
  test(c.fn + "(" + JSON.stringify(c.args).slice(1, -1) + ")", () => {
    assert.deepEqual(core[c.fn](...c.args), c.expect);
  });
}

// The numbers the articles themselves print. If one of these moves, an article is wrong.
test("the margin article's own numbers", () => {
  const r = core.markupVsMargin({ cost: 100, pct: 40 });
  assert.equal(r.priceAtMarkup, 140);
  assert.equal(r.realMarginPct, 28.6);
  assert.equal(r.priceAtMargin, 166.67);
  assert.deepEqual([20, 30, 40, 50, 66.7, 100].map(core.marginOfMarkup), [16.7, 23.1, 28.6, 33.3, 40, 50]);
});

test("the shop-rate article's own example: $45 labor, $95 overhead, $140 floor", () => {
  const r = core.costPerHour({ wage: 36, burdenPct: 15, benefitsMonth: 600, hoursWorkedWeek: 40, hoursBilledWeek: 24, overheadMonth: 6500 });
  assert.deepEqual(r, { laborPerHour: 45, overheadPerHour: 95, costPerHour: 140, unbilledHoursYear: 800 });
});

test("the three lines of a cost per hour always add up to the cent", () => {
  for (const wage of [18.5, 27, 33.33, 41.17, 62]) {
    for (const billed of [11, 19.5, 24, 31]) {
      const r = core.costPerHour({ wage, burdenPct: 13.7, benefitsMonth: 455, hoursWorkedWeek: 44, hoursBilledWeek: billed, overheadMonth: 5210 });
      assert.equal(core.round2(r.laborPerHour + r.overheadPerHour), r.costPerHour);
    }
  }
});
