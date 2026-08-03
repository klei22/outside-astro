import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";

test("keeps angle labels without drawing full angle-axis diameters", async () => {
  const source = await fs.readFile(
    new URL("../app/components/NatalWheel.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /aria-label="Chart angle labels"/);
  assert.match(source, /angleLabel\("ASC"/);
  assert.match(source, /angleLabel\("DSC"/);
  assert.match(source, /angleLabel\("MC"/);
  assert.match(source, /angleLabel\("IC"/);
  assert.doesNotMatch(source, /\[ascendant, descendant, "ASC–DSC"\]/);
  assert.doesNotMatch(source, /\[midheaven, imumCoeli, "MC–IC"\]/);
  assert.match(source, /fill="#171717"/);
  assert.match(source, /fill="#FFFFFF"/);
  assert.match(source, /PLANET_MARKER_RADIUS/);
  assert.match(source, /aria-label="Porphyry house numbers"/);
  assert.match(source, /HOUSE_NUMBER_RADIUS/);
  assert.match(source, /midpointLongitude/);
});

test("uses only verified autocomplete locations and omits the manual coordinate flow", async () => {
  const [pageSource, styleSource] = await Promise.all([
    fs.readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    fs.readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  for (const removed of ["City not listed", "manual-location-button", "customLatitude", "customLongitude", "customTimeZone", "Custom birth location"]) {
    assert.doesNotMatch(pageSource, new RegExp(removed));
  }
  assert.doesNotMatch(styleSource, /manual-location-button|custom-location|coordinate-pair/);
  assert.match(pageSource, /birthLocationShardUrl/);
  assert.match(pageSource, /GeoNames/);
});

test("presents occupied Porphyry placements in ascending house order", async () => {
  const source = await fs.readFile(
    new URL("../app/page.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /sort\(\(a, b\) => a\.house - b\.house \|\| a\.longitude - b\.longitude\)/);
  assert.match(source, /House 1 → House 12 · empty houses omitted/);
  assert.match(source, /PORPHYRY EDITORIAL POSITIONS/);
  assert.match(source, /<td className="house-number" aria-label=\{`House \$\{planet\.house\}`\}>\{planet\.house\}<\/td>/);
  assert.match(source, /House numbers require an exact birth time/);
  assert.match(source, /planetMotionLabel\(planet\.longitudeSpeed\)/);
});

test("uses accessible touch wheel dialogs instead of native date and time inputs", async () => {
  const pageSource = await fs.readFile(
    new URL("../app/page.tsx", import.meta.url),
    "utf8",
  );
  const pickerSource = await fs.readFile(
    new URL("../app/components/BirthWheelPickers.tsx", import.meta.url),
    "utf8",
  );
  const styles = await fs.readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );

  assert.doesNotMatch(pageSource, /type="date"/);
  assert.doesNotMatch(pageSource, /type="time"/);
  assert.match(pageSource, /aria-haspopup="dialog"/);
  assert.match(pageSource, /birthTime: ""/);
  assert.match(pickerSource, /WHAT’S YOUR BIRTH DATE\?/);
  assert.match(pickerSource, /WHAT TIME WERE YOU BORN\?/);
  assert.match(pickerSource, /role="dialog"/);
  assert.match(pickerSource, /role="listbox"/);
  assert.match(pickerSource, /I don&rsquo;t know/);
  assert.match(styles, /scroll-snap-type:\s*y mandatory/);
  assert.match(styles, /\.picker-selection-band/);
});

test("keeps celestial decoration semantic-free and print-safe", async () => {
  const pageSource = await fs.readFile(
    new URL("../app/page.tsx", import.meta.url),
    "utf8",
  );
  const layoutSource = await fs.readFile(
    new URL("../app/layout.tsx", import.meta.url),
    "utf8",
  );
  const styles = await fs.readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );

  assert.match(pageSource, /function CelestialBackdrop/);
  assert.match(pageSource, /aria-hidden="true"/);
  assert.match(pageSource, /celestial-ornament note/);
  assert.match(layoutSource, /Manrope/);
  assert.match(styles, /\.celestial-backdrop\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(styles, /\.form-shell\s*\{[^}]*border-radius:\s*32px/s);
  assert.match(styles, /@media print[\s\S]*\.celestial-backdrop/);
  assert.match(styles, /@media \(forced-colors: active\)/);
});

test("uses a dedicated 80 millimeter receipt printout", async () => {
  const [pageSource, styles] = await Promise.all([
    fs.readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    fs.readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(pageSource, /Print 80 mm receipt/);
  assert.match(pageSource, /function ReceiptPrintout/);
  assert.match(pageSource, /className="receipt-qr-link"/);
  assert.match(pageSource, /recommendation\.artist\.qrCodePath/);
  assert.match(pageSource, /recommendation\.artist\.jambaseUrl/);
  assert.match(pageSource, /theme\.summary/);
  assert.match(pageSource, /theme\.cue/);
  assert.match(pageSource, /recommendation\.lyric\.excerpt/);
  assert.match(pageSource, /recommendation\.lyric\.song/);
  assert.match(styles, /\.receipt-print\s*\{\s*display:\s*none/);
  assert.match(styles, /@page\s*\{\s*size:\s*auto;\s*margin:\s*0/);
  assert.match(styles, /@media print[\s\S]*width:\s*80mm !important/);
  assert.match(styles, /\.receipt-wheel\s*\{[^}]*width:\s*72mm !important/s);
  assert.match(styles, /\.receipt-qr-link img\s*\{[^}]*width:\s*32mm/s);
  assert.match(styles, /\.receipt-theme-readings/);
  assert.match(styles, /\.receipt-recommendation-times time\s*\{[^}]*font-size:\s*15pt/s);
});
