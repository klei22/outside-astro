import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import cities1000 from "cities-1000-structured";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const outputDirectory = join(projectRoot, "public", "data", "locations");

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function shardKeysForRecord(record) {
  const keys = new Set();
  for (const value of [record.name, record.asciiName ?? ""]) {
    const normalized = normalizeSearchText(value);
    for (const token of normalized.split(" ")) {
      if (token.length >= 2) keys.add(token.slice(0, 2));
    }
  }
  return keys;
}

const shards = new Map();
let placeCount = 0;
let latestModificationDate = "";

for (const record of cities1000()) {
  const row = [
    record.geonameId,
    record.name,
    record.asciiName ?? "",
    record.countryCode,
    record.admin1Code ?? "",
    record.latitude,
    record.longitude,
    record.timezone,
    record.population,
  ];

  placeCount += 1;
  const modificationDate = record.modificationDate.toISOString().slice(0, 10);
  if (modificationDate > latestModificationDate) latestModificationDate = modificationDate;

  for (const key of shardKeysForRecord(record)) {
    const rows = shards.get(key) ?? [];
    rows.push(row);
    shards.set(key, rows);
  }
}

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const [key, rows] of [...shards.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  rows.sort((a, b) => b[8] - a[8] || a[1].localeCompare(b[1]) || a[0] - b[0]);
  await writeFile(join(outputDirectory, `${key}.json`), JSON.stringify(rows));
}

const manifest = {
  schemaVersion: 1,
  source: "GeoNames cities1000 via cities-1000-structured@1.0.1",
  sourceUrl: "https://www.geonames.org/",
  license: "CC-BY-4.0",
  placeCount,
  shardCount: shards.size,
  latestDatasetModificationDate: latestModificationDate,
  shardKey: "first two normalized letters of any city-name word",
  fields: [
    "geonameId",
    "name",
    "asciiName",
    "countryCode",
    "admin1Code",
    "latitude",
    "longitude",
    "timeZone",
    "population",
  ],
};

await writeFile(join(outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${placeCount.toLocaleString("en-US")} places across ${shards.size} shards.`);
