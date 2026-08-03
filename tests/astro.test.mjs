import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";
import { Astrosk, SE } from "astrosk-wasm";
import { formatZodiacPosition, houseForLongitude, localCivilTimeToUtc, planetMotionLabel } from "../lib/astro.ts";

test("converts a historical San Francisco civil time without using the kiosk timezone", () => {
  assert.equal(localCivilTimeToUtc("1985-02-06", "12:00", "America/Los_Angeles").toISOString(), "1985-02-06T20:00:00.000Z");
});

test("assigns longitudes to Porphyry intervals across zero Aries", () => {
  const cusps = [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320];
  assert.equal(houseForLongitude(359, cusps), 1);
  assert.equal(houseForLongitude(0, cusps), 1);
  assert.equal(houseForLongitude(20, cusps), 2);
  assert.equal(houseForLongitude(349.9, cusps), 12);
});

test("formats zodiac positions with full sign names", () => {
  assert.equal(formatZodiacPosition(317.989404884698), "AQUARIUS 17°59′");
  assert.equal(formatZodiacPosition(154.1765256157845), "VIRGO 4°11′");
});

test("distinguishes stationary motion from retrograde motion", () => {
  assert.equal(planetMotionLabel(-0.0005092438547138557), "STATIONARY");
  assert.equal(planetMotionLabel(-0.01), "RETROGRADE");
  assert.equal(planetMotionLabel(0.01), "DIRECT");
});

test("Swiss Ephemeris 2.10.03 matches the 1985 reference chart with Porphyry houses", async () => {
  const wasm = await fs.readFile(new URL("../node_modules/astrosk-wasm/wasm/astrosk.wasm", import.meta.url));
  const bytes = wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength);
  const engine = await Astrosk.init({ locateWasm: bytes, noEphePath: true });
  try {
    await engine.setEphePath(new URL("../node_modules/astrosk-wasm/deps/ephe", import.meta.url).pathname, {
      files: ["sepl_18.se1", "semo_18.se1", "seleapsec.txt"],
      optional: false,
    });
    const jdUt = engine.utcToJd({ year: 1985, month: 2, day: 6, hour: 20, minute: 0, second: 0 }).jdUt;
    const houses = engine.houses(jdUt, 37.7749, -122.4194, SE.HSYS.PORPHYRIUS);
    const flags = SE.FLG.SWIEPH | SE.FLG.SPEED;
    const expectedCusps = [
      63.691755224040286, 86.46460661084876, 109.23745799765723,
      132.0103093844657, 169.2374579976572, 206.46460661084876,
      243.6917552240403, 266.46460661084876, 289.2374579976572,
      312.0103093844657, 349.2374579976572, 26.46460661084876,
    ];
    const cusps = houses.cusps.slice(1, 13);
    const expectedPlanets = [
      [SE.SUN, "Sun", 317.989404884698, 10],
      [SE.MOON, "Moon", 154.1765256157845, 4],
      [SE.MERCURY, "Mercury", 308.9131804589069, 9],
      [SE.VENUS, "Venus", 4.0186553801660745, 11],
      [SE.MARS, "Mars", 3.0924496168416105, 11],
      [SE.JUPITER, "Jupiter", 300.04218420783747, 9],
      [SE.SATURN, "Saturn", 237.42994180605692, 6],
      [SE.URANUS, "Uranus", 257.141735351121, 7],
      [SE.NEPTUNE, "Neptune", 272.741104594933, 8],
      [SE.PLUTO, "Pluto", 214.7484063934657, 6],
    ];

    assert.equal(engine.version(), "2.10.03");
    assert.ok(Math.abs(houses.ascmc[0] - 63.691755224040286) < 1e-7);
    assert.ok(Math.abs(houses.ascmc[1] - 312.0103093844657) < 1e-7);
    expectedCusps.forEach((expected, index) => {
      assert.ok(Math.abs(cusps[index] - expected) < 1e-7, `House ${index + 1} cusp`);
    });
    expectedPlanets.forEach(([body, name, expectedLongitude, expectedHouse]) => {
      const planet = engine.calcUt(jdUt, body, flags);
      assert.equal(planet.retFlags, flags, `${name} flags`);
      assert.ok(Math.abs(planet.longitude - expectedLongitude) < 1e-7, `${name} longitude`);
      assert.equal(houseForLongitude(planet.longitude, cusps), expectedHouse, `${name} house`);
    });
  } finally {
    engine.close();
  }
});
