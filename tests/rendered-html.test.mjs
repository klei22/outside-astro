import assert from "node:assert/strict";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, developmentPreviewMeta);
  assert.match(html, /<title>Music Astrology<\/title>/i);
  assert.match(html, /Outside Astro/i);
  assert.match(html, /MUSIC ASTROLOGY(?:\s*\/\s*01)?/i);
  assert.match(html, /Where music[\s\S]{0,40}meets Astrology/i);
  assert.match(html, /Create my Music Astrology Reading/i);
  assert.match(html, /aria-label="Outside Astro"/i);
  assert.doesNotMatch(html, />\s*NATAL CHART KIOSK(?:\s*\/\s*01)?\s*</i);
  assert.doesNotMatch(html, /Your sky,[\s\S]{0,40}at first breath/i);
  assert.doesNotMatch(html, /Create my natal chart/i);
  assert.match(html, /Birth details/i);
  assert.match(html, /Porphyry houses/i);
  assert.match(html, /AGPL-3\.0-or-later/i);
  assert.match(html, /Start typing a city/);
  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /Select month, day, year/);
  assert.match(html, /Select hour and minute/);
  assert.doesNotMatch(html, /type="date"/);
  assert.doesNotMatch(html, /type="time"/);
  assert.doesNotMatch(html, /<select[^>]+name="location"/i);
});
