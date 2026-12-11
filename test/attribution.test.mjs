import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// Ops shows which marketing pays off (2026-12-11). Every button out to the app says which
// page it was on, and a video or referral label still rides along and still wins.
const JS = fs.readFileSync(new URL("../src/scripts/attribution.js", import.meta.url), "utf8");

function run(href, search, stored) {
  const store = new Map(stored ? [["dh_src", JSON.stringify(stored)]] : []);
  const a = { href };
  const window = {
    location: { search, pathname: "/the-markup/shop-rate/" },
    localStorage: { getItem: (k) => store.get(k) || null, setItem: (k, v) => store.set(k, v) },
  };
  const document = { querySelectorAll: () => [a] };
  new Function("window", "document", "URLSearchParams", "URL", JS)(window, document, URLSearchParams, URL);
  return new URL(a.href).searchParams;
}

test("a plain visit tags the button with the page it was on", () => {
  const p = run("https://dead-hand.app/", "", null);
  assert.equal(p.get("src"), "site-shop-rate");
  assert.equal(p.get("ref"), null);
});

test("a video label rides along beside the page", () => {
  const p = run("https://dead-hand.app/", "?ref=video", null);
  assert.equal(p.get("ref"), "video");
  assert.equal(p.get("src"), "site-shop-rate");
});

test("a link that already names its src keeps it", () => {
  const p = run("https://dead-hand.app/?src=calc-burden", "", null);
  assert.equal(p.get("src"), "calc-burden");
});

test("nothing personal survives into the label", () => {
  const p = run("https://dead-hand.app/", "?ref=founder@getdeadhand.com", null);
  assert.equal(p.get("ref"), null);
});