import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  FESTIVAL_ARTISTS,
  OUTSIDE_LANDS_2026,
} from "../lib/outsideLands2026.ts";
import { FESTIVAL_LYRIC_EXCERPTS } from "../lib/outsideLandsLyrics.ts";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));

test("unknown birth time uses consensus positions and omits time-dependent chart data", async () => {
  const [pageSource, astroSource, wheelSource] = await Promise.all([
    fs.readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    fs.readFile(new URL("../lib/astro.ts", import.meta.url), "utf8"),
    fs.readFile(new URL("../app/components/NatalWheel.tsx", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(
    pageSource,
    /Porphyry houses depend on the horizon at the exact time of birth/,
  );
  assert.match(pageSource, /I don&rsquo;t know my exact birth time/);
  assert.match(
    astroSource,
    /samplesAcrossLocalDate\(input\.date, input\.timeZone, 25\)/,
  );
  assert.match(
    astroSource,
    /const threshold = Math\.ceil\(samples\.length \* 0\.8\)/,
  );

  const dateOnlyFunction = astroSource.slice(
    astroSource.indexOf("export async function calculateDateOnlyNatalChart"),
  );
  assert.match(dateOnlyFunction, /mode: "date-only"/);
  assert.match(dateOnlyFunction, /birthTimeKnown: false/);
  assert.match(dateOnlyFunction, /houseSystem: null/);
  assert.match(dateOnlyFunction, /cusps: \[\]/);
  assert.match(dateOnlyFunction, /ascendant: null/);
  assert.match(dateOnlyFunction, /midheaven: null/);
  assert.match(dateOnlyFunction, /descendant: null/);
  assert.match(dateOnlyFunction, /imumCoeli: null/);
  assert.match(astroSource, /house: null/);

  assert.match(pageSource, /cusps=\{timed \?[^\n]+: undefined\}/);
  assert.match(pageSource, /angles=\{timed \?[^\n]+: undefined\}/);
  assert.match(pageSource, /House numbers require an exact birth time/);
  assert.match(wheelSource, /\{angles \? <g aria-label="Porphyry house cusps">/);
  assert.match(wheelSource, /\{angles \? <g aria-label="Chart angle labels">/);
});

test("ships reviewed short lyric excerpts for three distinct music themes", () => {
  const artistIds = new Set(FESTIVAL_ARTISTS.map((artist) => artist.artistId));
  const excerptsByTheme = new Map();

  assert.equal(FESTIVAL_LYRIC_EXCERPTS.length, 9);
  for (const entry of FESTIVAL_LYRIC_EXCERPTS) {
    assert.ok(artistIds.has(entry.artistId), `Unknown lyric artist id: ${entry.artistId}`);
    assert.ok(["love", "connection", "transformation"].includes(entry.themeKey));
    assert.ok(entry.song.trim().length > 0);
    assert.ok(entry.excerpt.trim().length > 0);
    assert.ok(entry.excerpt.trim().split(/\s+/).length <= 10, `${entry.song} excerpt is longer than ten words`);
    assert.ok(!entry.excerpt.includes("\n"));
    assert.match(entry.spotifyUrl, /^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]+$/);
    excerptsByTheme.set(entry.themeKey, (excerptsByTheme.get(entry.themeKey) ?? 0) + 1);
  }

  assert.deepEqual(Object.fromEntries(excerptsByTheme), {
    love: 3,
    connection: 3,
    transformation: 3,
  });
});

test("every curated Outside Lands artist has an image and valid performance data", async () => {
  assert.ok(FESTIVAL_ARTISTS.length > 0);
  assert.match(OUTSIDE_LANDS_2026.officialScheduleUrl, /^https:\/\//);
  assert.match(OUTSIDE_LANDS_2026.verifiedAt, /^2026-\d{2}-\d{2}$/);

  const ids = new Set();
  const imagePaths = new Set();
  const qrCodePaths = new Set();
  for (const artist of FESTIVAL_ARTISTS) {
    assert.ok(Number.isInteger(artist.artistId) && artist.artistId > 0);
    assert.ok(!ids.has(artist.artistId), `Duplicate artist id: ${artist.artistId}`);
    ids.add(artist.artistId);
    assert.ok(artist.name.trim().length > 0);
    assert.match(artist.imagePath, /^\/artists\/[a-z0-9-]+\.jpg$/);
    assert.ok(!imagePaths.has(artist.imagePath), `Duplicate artist image: ${artist.imagePath}`);
    imagePaths.add(artist.imagePath);

    const image = await fs.readFile(
      path.join(projectRoot, "public", artist.imagePath.slice(1)),
    );
    assert.ok(image.length > 1_000, `${artist.name} image is unexpectedly small`);
    assert.equal(image[0], 0xff, `${artist.name} image is not a JPEG`);
    assert.equal(image[1], 0xd8, `${artist.name} image is not a JPEG`);

    assert.match(artist.jambaseUrl, /^https:\/\/www\.jambase\.com\/band\/[a-z0-9-]+$/);
    assert.match(artist.qrCodePath, /^\/jambase-qr\/[a-z0-9-]+\.png$/);
    assert.ok(!qrCodePaths.has(artist.qrCodePath), `Duplicate artist QR code: ${artist.qrCodePath}`);
    qrCodePaths.add(artist.qrCodePath);
    const qrCode = await fs.readFile(
      path.join(projectRoot, "public", artist.qrCodePath.slice(1)),
    );
    assert.deepEqual(
      [...qrCode.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      `${artist.name} QR code is not a PNG`,
    );

    assert.ok(artist.performances.length > 0, `${artist.name} has no performance`);
    for (const performance of artist.performances) {
      assert.match(performance.start, /^2026-08-(07|08|09)T\d{2}:\d{2}:00-07:00$/);
      assert.match(performance.end, /^2026-08-(07|08|09)T\d{2}:\d{2}:00-07:00$/);
      assert.ok(Date.parse(performance.start) < Date.parse(performance.end));
      assert.ok(performance.stage.trim().length > 0);
    }
  }
});
