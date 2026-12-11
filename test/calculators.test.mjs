// The three free calculators, as built. Reads dist/, so `npm test` builds first.
//
// What Trevor decided on 2026-12-09, held in place:
//   - a live answer from the default numbers is in the page before any script runs
//   - one hand-off under the result, and its link carries its own src label
//   - no tracking scripts, nothing loaded from anywhere else
//   - nothing from The Book: these pages price no job

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CALCS } from "../src/lib/calc-view.js";

const ROOT = path.join(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const PAGES = {
  markup: "the-markup/margin-vs-markup",
  labor: "the-markup/shop-rate",
  service: "the-markup/service-call-break-even",
};
const LABELS = { markup: "calc-markup", labor: "calc-burden", service: "calc-service-call" };

const html = (p) => fs.readFileSync(path.join(DIST, p, "index.html"), "utf8");
const decode = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

test("the site was built", () => {
  assert.ok(fs.existsSync(path.join(DIST, "index.html")), "run `npm run build` first");
});

for (const id of Object.keys(PAGES)) {
  const c = CALCS[id];
  const first = c.view(c.defaults);

  test(id + ": the answer for the default numbers is in the page as served", () => {
    const page = decode(html(PAGES[id]));
    assert.match(page, new RegExp('data-calc="' + id + '"'));
    assert.equal(first.note, "", "the defaults are a valid set of numbers");
    for (const r of first.rows) {
      assert.ok(page.includes(">" + r.k + "<"), "row label: " + r.k);
      assert.ok(page.includes(">" + r.v + "<"), "row value: " + r.v);
    }
    for (const f of c.fields) {
      assert.match(page, new RegExp('data-in="' + f.key + '"[^>]*value="' + f.value + '"'));
    }
  });

  test(id + ": one hand-off, using the number, with its own src label", () => {
    const page = decode(html(PAGES[id]));
    assert.ok(first.handoff.length > 20);
    assert.ok(page.includes(first.handoff), "the hand-off sentence, with the default answer in it");
    const u = new URL(c.link.href);
    assert.equal(u.origin, "https://dead-hand.app");
    assert.equal(u.searchParams.get("src"), LABELS[id]);
    // The same shape the app accepts for a signup label.
    assert.match(LABELS[id], /^[a-z0-9_-]{1,32}$/);
    assert.equal(page.split('href="' + c.link.href + '"').length - 1, 1, "exactly one such link");
    assert.equal(page.split('class="calc-hand"').length - 1, 1, "exactly one hand-off");
  });

  test(id + ": nothing is loaded from anywhere else, and the calculator is ASCII", () => {
    const raw = html(PAGES[id]);
    const srcs = [...raw.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
    for (const s of srcs) assert.ok(s.startsWith("/"), "script from another host: " + s);
    assert.doesNotMatch(raw, /googletagmanager|google-analytics|gtag\(|fbq\(|hotjar|segment\.com|plausible|clarity\.ms/i);
    // The calculator's own markup. (The shared footer carries two dashes in aria-labels, from
    // before this; that is the footer's to fix, not something to hide by loosening this.)
    const start = raw.indexOf('<section class="calc"');
    const calc = raw.slice(start, raw.indexOf("</section>", start));
    assert.ok(start > 0 && calc.length > 500, "the calculator is on the page");
    assert.ok(Buffer.from(calc, "utf8").every((b) => b < 128), "a non-ASCII byte reached the calculator");
  });
}

test("the numbers a calculator opens on are the numbers its article prints", () => {
  const m = decode(html(PAGES.markup));
  for (const s of ["$140.00", "28.6%", "$166.67"]) assert.ok(m.split(s).length - 1 >= 2, s + " in the article and in the calculator");
  const l = decode(html(PAGES.labor));
  assert.ok(l.includes("<b>$45</b>") && l.includes(">$45.00<"));
  assert.ok(l.includes("<b>$95</b>") && l.includes(">$95.00<"));
  assert.ok(l.includes("<b>$140</b>") && l.includes(">$140.00<"));
});

test("the calculators price no job: nothing from The Book is in them", () => {
  const view = fs.readFileSync(path.join(ROOT, "src", "lib", "calc-view.js"), "utf8");
  const core = fs.readFileSync(path.join(ROOT, "src", "lib", "pricing-core.js"), "utf8");
  for (const src of [view, core]) {
    assert.doesNotMatch(src, /water heater|changeout|drain clean|starter|labor_hours|book_jobs/i);
  }
  const imports = [...view.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./pricing-core.js"]);
});

test("the new page is in the sitemap and on The Markup's list", () => {
  const map = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  assert.match(map, /<loc>https:\/\/getdeadhand\.com\/the-markup\/service-call-break-even\/<\/loc>/);
  assert.match(html("the-markup"), /href="\/the-markup\/service-call-break-even\/"/);
});

// Trevor's walkthrough, 2026-12-11: help lines only where people guess, and wording that
// says only what the app does.
test("help lines sit under the fields people guess at, and nowhere else", () => {
  const labor = decode(html(PAGES.labor));
  assert.ok(labor.includes("For one truck and tech: fuel, insurance, phone, software, rent."));
  assert.ok(labor.includes("Hours a customer pays for."));
  const service = decode(html(PAGES.service));
  assert.ok(/<a class="inline" href="\/the-markup\/shop-rate\/#calculator">The cost per hour calculator works it out\.<\/a>/.test(service));
  assert.equal(decode(html(PAGES.markup)).split('class="calc-h"').length - 1, 0);
});

test("the hand-offs claim only what the app does", () => {
  const m = CALCS.markup.view({ cost: 100, pct: 40 });
  assert.match(m.handoff, /prices your parts at the margin you set/);
  assert.equal(m.rows[3].k, "Price for a real 40% margin");
  assert.match(CALCS.markup.view({ cost: 100, pct: 120 }).note, /can only be a markup/);
  assert.doesNotMatch(CALCS.service.view(CALCS.service.defaults).handoff, /add the fee/);
  assert.match(CALCS.service.view(CALCS.service.defaults).handoff, /can bill the first hour at your service-call rate/);
});