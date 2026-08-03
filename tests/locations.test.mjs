import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";
import {
  BIRTH_LOCATIONS,
  birthLocationShardKey,
  expandBirthLocationRows,
  locationDisplayLabel,
  mergeBirthLocations,
  searchBirthLocations,
} from "../lib/locations.ts";

async function searchExpandedIndex(query, limit = 6) {
  const shard = birthLocationShardKey(query);
  assert.ok(shard, `Expected a shard for ${query}`);
  const rows = JSON.parse(await fs.readFile(new URL(`../public/data/locations/${shard}.json`, import.meta.url), "utf8"));
  return searchBirthLocations(query, limit, mergeBirthLocations(BIRTH_LOCATIONS, expandBirthLocationRows(rows)));
}

test("ranks San Francisco first for partial and alias searches", () => {
  for (const query of ["San Fran", "san franc", "SF"]) {
    assert.equal(searchBirthLocations(query)[0]?.id, "san-francisco", query);
  }
  assert.equal(locationDisplayLabel(searchBirthLocations("San Fran")[0]), "San Francisco, CA");
});

test("distinguishes South San Francisco aliases", () => {
  assert.equal(searchBirthLocations("SSF")[0]?.id, "south-san-francisco");
  assert.equal(searchBirthLocations("south san")[0]?.id, "south-san-francisco");
});

test("matches cities without requiring accents", () => {
  assert.equal(searchBirthLocations("sao paulo")[0]?.id, "sao-paulo");
});

test("finds San Leandro and other Bay Area cities in the expanded index", async () => {
  const expected = new Map([
    ["San Leandro", "San Leandro, CA"],
    ["Berkeley CA", "Berkeley, CA"],
    ["Hayward CA", "Hayward, CA"],
    ["Fremont CA", "Fremont, CA"],
    ["San Mateo CA", "San Mateo, CA"],
    ["Redwood City", "Redwood City, CA"],
    ["Palo Alto", "Palo Alto, CA"],
    ["Richmond CA", "Richmond, CA"],
    ["Walnut Creek", "Walnut Creek, CA"],
    ["San Rafael CA", "San Rafael, CA"],
    ["Vallejo CA", "Vallejo, CA"],
  ]);

  for (const [query, display] of expected) {
    const match = (await searchExpandedIndex(query))[0];
    assert.ok(match, query);
    assert.equal(locationDisplayLabel(match), display, query);
  }
});

test("ships a large, valid, deterministic offline city index", async () => {
  const manifest = JSON.parse(await fs.readFile(new URL("../public/data/locations/manifest.json", import.meta.url), "utf8"));
  assert.ok(manifest.placeCount >= 140_000);
  assert.ok(manifest.shardCount >= 500);
  assert.equal(manifest.license, "CC-BY-4.0");

  const rows = JSON.parse(await fs.readFile(new URL("../public/data/locations/sa.json", import.meta.url), "utf8"));
  const locations = expandBirthLocationRows(rows);
  const ids = new Set();
  for (const location of locations) {
    assert.ok(!ids.has(location.id), `Duplicate city id ${location.id}`);
    ids.add(location.id);
    assert.ok(Number.isFinite(location.latitude) && location.latitude >= -90 && location.latitude <= 90);
    assert.ok(Number.isFinite(location.longitude) && location.longitude >= -180 && location.longitude <= 180);
    assert.doesNotThrow(() => new Intl.DateTimeFormat("en-US", { timeZone: location.timeZone }));
    assert.notEqual(location.id, "custom");
  }
  assert.ok(locations.length > 1_000);
  assert.ok(searchBirthLocations("San Leandro", 6, locations).length <= 6);
});
