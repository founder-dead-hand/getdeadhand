// The three Shorts inside their Markup articles (Trevor, 2026-12-11). Reads dist/, so
// `npm test` builds first.
//
//   - each Short in its own article, once
//   - nothing from YouTube on the page until a tap: no frame, image or script from it
//   - a scheduled Short is hidden until the moment YouTube Studio makes it public
//   - the only outside frame the site allows is YouTube's no-cookie player

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const page = (p) => fs.readFileSync(path.join(ROOT, "dist", "the-markup", p, "index.html"), "utf8");
const SHORTS = [
  { page: "shop-rate", id: "EhVk8ruOKYU", from: "" },
  { page: "write-an-estimate", id: "V1vETfqKenA", from: "2026-12-15T08:00:00-05:00" },
  { page: "margin-vs-markup", id: "8FOgkATS5wY", from: "2026-12-22T08:00:00-05:00" },
];

for (const s of SHORTS) {
  test(s.page + ": its Short, once, and nothing from YouTube until a tap", () => {
    const html = page(s.page);
    const figs = html.match(/<figure class="short"[^>]*>/g) || [];
    assert.equal(figs.length, 1);
    assert.match(figs[0], new RegExp('data-yt="' + s.id + '"'));
    // What a browser fetches or shows: markup, not the stylesheet's comments or the tap script.
    const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
    assert.doesNotMatch(withoutScripts, /youtube|ytimg|<iframe/i);
    assert.ok(/youtube-nocookie\.com\/embed\//.test(html), "the tap loads the no-cookie player");
    const fig = html.match(/<figure class="short"[\s\S]*?<\/figure>/)[0];
    assert.ok(Buffer.from(fig, "utf8").every((b) => b < 128), "ASCII only");
  });

  test(s.page + ": " + (s.from ? "hidden until " + s.from : "shown, it is public"), () => {
    const fig = page(s.page).match(/<figure class="short"[^>]*>/)[0];
    if (s.from) {
      assert.match(fig, new RegExp('data-from="' + s.from.replace(/[+]/g, "\\+") + '"'));
      assert.match(fig, / hidden(>|\s)/);
      assert.ok(Number.isFinite(Date.parse(s.from)), "a date a browser can read");
    } else {
      assert.doesNotMatch(fig, / hidden(>|\s)/);
    }
  });
}

test("the script shows a scheduled Short only after its moment", () => {
  const html = page("write-an-estimate");
  // The shipped script is minified; read it without its spaces.
  assert.match(html.replace(/\s+/g, ""), /if\(!Number\.isFinite\((\w+)\)\|\|Date\.now\(\)<\1\)return/);
});

test("the only outside frame allowed is the no-cookie player", () => {
  const toml = fs.readFileSync(path.join(ROOT, "netlify.toml"), "utf8");
  const csp = toml.match(/Content-Security-Policy = "([^"]+)"/)[1];
  const frame = csp.split(";").map((x) => x.trim()).find((x) => x.startsWith("frame-src"));
  assert.equal(frame, "frame-src https://www.youtube-nocookie.com");
  assert.match(csp, /img-src 'self' data:/, "no image from YouTube is allowed, and none is used");
});
