import type { Astrosk } from "astrosk-wasm";

export const SIGN_NAMES = [
  "ARIES", "TAURUS", "GEMINI", "CANCER", "LEO", "VIRGO",
  "LIBRA", "SCORPIO", "SAGITTARIUS", "CAPRICORN", "AQUARIUS", "PISCES",
] as const;

export type PlanetName = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";
export type AspectName = "Conjunction" | "Opposition" | "Square" | "Trine" | "Sextile";
export type PlanetMotion = "DIRECT" | "RETROGRADE" | "STATIONARY";

export type EphemerisPlanet = {
  id: number;
  name: PlanetName;
  glyph: string;
  longitude: number;
  longitudeSpeed: number;
};

export type NatalPlanet = EphemerisPlanet & {
  house: number | null;
  /** Maximum sampled angular distance from the displayed date-only position. */
  uncertaintyDegrees: number;
  /** Whether every birth-date sample remains in the same tropical sign. */
  signStable: boolean;
};

export type NatalAspect = {
  from: PlanetName;
  to: PlanetName;
  type: AspectName;
  angle: number;
  orb: number;
};

export type NatalChart = {
  mode: "timed" | "date-only";
  birthTimeKnown: boolean;
  zodiac: "Tropical";
  houseSystem: "Porphyry" | null;
  swissVersion: string;
  jdUt: number | null;
  utcIso: string | null;
  cusps: number[];
  ascendant: number | null;
  midheaven: number | null;
  descendant: number | null;
  imumCoeli: number | null;
  planets: NatalPlanet[];
  aspects: NatalAspect[];
  /** One exact sample for timed charts; 25 samples across a date otherwise. */
  samples: EphemerisPlanet[][];
};

type LocalParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

const BODY_DATA: Array<{ id: number; name: PlanetName; glyph: string }> = [
  { id: 0, name: "Sun", glyph: "☉" },
  { id: 1, name: "Moon", glyph: "☽" },
  { id: 2, name: "Mercury", glyph: "☿" },
  { id: 3, name: "Venus", glyph: "♀" },
  { id: 4, name: "Mars", glyph: "♂" },
  { id: 5, name: "Jupiter", glyph: "♃" },
  { id: 6, name: "Saturn", glyph: "♄" },
  { id: 7, name: "Uranus", glyph: "♅" },
  { id: 8, name: "Neptune", glyph: "♆" },
  { id: 9, name: "Pluto", glyph: "♇" },
];

export const MAJOR_ASPECTS: ReadonlyArray<{ type: AspectName; angle: number; orb: number }> = [
  { type: "Conjunction", angle: 0, orb: 7 },
  { type: "Opposition", angle: 180, orb: 7 },
  { type: "Square", angle: 90, orb: 6 },
  { type: "Trine", angle: 120, orb: 6 },
  { type: "Sextile", angle: 60, orb: 4 },
];

let enginePromise: Promise<{ engine: Astrosk; SE: typeof import("astrosk-wasm")["SE"] }> | undefined;

export function normalizeDegrees(value: number) {
  return ((value % 360) + 360) % 360;
}

export function signOf(longitude: number) {
  return SIGN_NAMES[Math.floor(normalizeDegrees(longitude) / 30)];
}

export function formatZodiacPosition(longitude: number, includeSeconds = false) {
  const normalized = normalizeDegrees(longitude);
  if (!includeSeconds) {
    const roundedLongitude = normalizeDegrees(Math.round(normalized * 60) / 60);
    const sign = SIGN_NAMES[Math.floor(roundedLongitude / 30)];
    const totalMinutes = Math.round((roundedLongitude % 30) * 60);
    return `${sign} ${Math.floor(totalMinutes / 60)}°${String(totalMinutes % 60).padStart(2, "0")}′`;
  }
  const roundedLongitude = normalizeDegrees(Math.round(normalized * 3600) / 3600);
  const sign = SIGN_NAMES[Math.floor(roundedLongitude / 30)];
  const totalSeconds = Math.round((roundedLongitude % 30) * 3600);
  const degrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${sign} ${degrees}°${String(minutes).padStart(2, "0")}′${String(totalSeconds % 60).padStart(2, "0")}″`;
}

/**
 * A very small signed speed is more useful to readers as "stationary" than
 * as an apparent direct/retrograde flip caused by a few ten-thousandths of a
 * degree per day. The threshold also matches the supplied 1985 reference,
 * where Pluto is within 0.001°/day of its station.
 */
export function planetMotionLabel(longitudeSpeed: number): PlanetMotion {
  if (Math.abs(longitudeSpeed) < 0.001) return "STATIONARY";
  return longitudeSpeed < 0 ? "RETROGRADE" : "DIRECT";
}

export function houseForLongitude(longitude: number, cusps: number[]) {
  for (let index = 0; index < 12; index += 1) {
    const start = normalizeDegrees(cusps[index]);
    const end = normalizeDegrees(cusps[(index + 1) % 12]);
    const offset = normalizeDegrees(longitude - start);
    const span = normalizeDegrees(end - start);
    if (offset < span || offset < 1e-10) return index + 1;
  }
  throw new Error("The planet could not be assigned to a Porphyry house.");
}

function parseInput(date: string, time: string): LocalParts {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) throw new Error("Enter a complete birth date and time.");
  return { year, month, day, hour, minute, second: 0 };
}

function zonedParts(timestamp: number, timeZone: string): LocalParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const parts = Object.fromEntries(formatter.formatToParts(new Date(timestamp)).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
    hour: Number(parts.hour), minute: Number(parts.minute), second: Number(parts.second),
  };
}

function partsStamp(parts: LocalParts) {
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

function sameParts(a: LocalParts, b: LocalParts) {
  return a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute;
}

export function localCivilTimeToUtc(date: string, time: string, timeZone: string) {
  const desired = parseInput(date, time);
  new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
  const desiredStamp = partsStamp(desired);
  let candidate = desiredStamp;
  for (let iteration = 0; iteration < 4; iteration += 1) {
    const represented = zonedParts(candidate, timeZone);
    const adjustment = desiredStamp - partsStamp(represented);
    candidate += adjustment;
    if (adjustment === 0) break;
  }
  if (!sameParts(zonedParts(candidate, timeZone), desired)) {
    throw new Error("That local time did not occur at this location, likely because of a daylight-saving change. Please choose another exact time.");
  }
  const alternatives = [candidate - 7_200_000, candidate - 5_400_000, candidate - 3_600_000, candidate - 1_800_000, candidate, candidate + 1_800_000, candidate + 3_600_000, candidate + 5_400_000, candidate + 7_200_000]
    .filter((stamp) => sameParts(zonedParts(stamp, timeZone), desired));
  return new Date(Math.min(...alternatives));
}

async function getBrowserEngine() {
  enginePromise ??= (async () => {
    const { Astrosk, SE } = await import("astrosk-wasm");
    const engine = await Astrosk.init({ locateWasm: "/swiss/astrosk.wasm", noEphePath: true });
    await engine.setEphePath("/swiss", { files: ["sepl_18.se1", "semo_18.se1", "seleapsec.txt"], optional: false });
    if (engine.version() !== "2.10.03") throw new Error("Unexpected Swiss Ephemeris version.");
    return { engine, SE };
  })();
  return enginePromise;
}

export function majorAspectBetween(
  first: Pick<EphemerisPlanet, "name" | "longitude">,
  second: Pick<EphemerisPlanet, "name" | "longitude">,
) {
  const raw = Math.abs(normalizeDegrees(first.longitude - second.longitude));
  const separation = Math.min(raw, 360 - raw);
  let best: { type: AspectName; angle: number; orb: number; allowedOrb: number } | undefined;
  for (const aspect of MAJOR_ASPECTS) {
    const orb = Math.abs(separation - aspect.angle);
    const luminaryBonus = first.name === "Sun" || first.name === "Moon" || second.name === "Sun" || second.name === "Moon" ? 1 : 0;
    const allowedOrb = aspect.orb + luminaryBonus;
    if (orb <= allowedOrb && (!best || orb < best.orb)) {
      best = { type: aspect.type, angle: separation, orb, allowedOrb };
    }
  }
  return best;
}

function findAspects(planets: Array<Pick<EphemerisPlanet, "id" | "name" | "longitude">>) {
  const found: NatalAspect[] = [];
  for (let a = 0; a < planets.length; a += 1) {
    for (let b = a + 1; b < planets.length; b += 1) {
      const best = majorAspectBetween(planets[a], planets[b]);
      if (best) found.push({ from: planets[a].name, to: planets[b].name, type: best.type, angle: best.angle, orb: best.orb });
    }
  }
  return found.sort((a, b) => a.orb - b.orb);
}

function julianDayForUtc(engine: Astrosk, utc: Date) {
  return engine.utcToJd({
    year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate(),
    hour: utc.getUTCHours(), minute: utc.getUTCMinutes(), second: utc.getUTCSeconds(),
  }).jdUt;
}

function positionsAtJulianDay(engine: Astrosk, SE: typeof import("astrosk-wasm")["SE"], jdUt: number): EphemerisPlanet[] {
  const flags = SE.FLG.SWIEPH | SE.FLG.SPEED;
  return BODY_DATA.map((body) => {
    const result = engine.calcUt(jdUt, body.id, flags);
    if ((result.retFlags & SE.FLG.SWIEPH) === 0) throw new Error(`Swiss Ephemeris data was unavailable for ${body.name}.`);
    return { ...body, longitude: normalizeDegrees(result.longitude), longitudeSpeed: result.longitudeSpeed };
  });
}

function addCalendarDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

async function samplesAcrossLocalDate(date: string, timeZone: string, count: number) {
  const start = localCivilTimeToUtc(date, "00:00", timeZone).valueOf();
  const end = localCivilTimeToUtc(addCalendarDay(date), "00:00", timeZone).valueOf();
  const { engine, SE } = await getBrowserEngine();
  return Array.from({ length: count }, (_, index) => {
    const stamp = start + ((index + 0.5) / count) * (end - start);
    return positionsAtJulianDay(engine, SE, julianDayForUtc(engine, new Date(stamp)));
  });
}

function circularMean(longitudes: number[]) {
  const vector = longitudes.reduce((sum, longitude) => {
    const radians = longitude * Math.PI / 180;
    return { x: sum.x + Math.cos(radians), y: sum.y + Math.sin(radians) };
  }, { x: 0, y: 0 });
  return normalizeDegrees(Math.atan2(vector.y, vector.x) * 180 / Math.PI);
}

function angularDistance(first: number, second: number) {
  const raw = Math.abs(normalizeDegrees(first - second));
  return Math.min(raw, 360 - raw);
}

function representativePlanets(samples: EphemerisPlanet[][]): NatalPlanet[] {
  return BODY_DATA.map((body, planetIndex) => {
    const positions = samples.map((sample) => sample[planetIndex]);
    const longitude = circularMean(positions.map((planet) => planet.longitude));
    return {
      ...body,
      longitude,
      longitudeSpeed: positions.reduce((sum, planet) => sum + planet.longitudeSpeed, 0) / positions.length,
      house: null,
      uncertaintyDegrees: Math.max(...positions.map((planet) => angularDistance(planet.longitude, longitude))),
      signStable: new Set(positions.map((planet) => signOf(planet.longitude))).size === 1,
    };
  });
}

function consensusAspects(samples: EphemerisPlanet[][]) {
  const threshold = Math.ceil(samples.length * 0.8);
  const observations = new Map<string, NatalAspect[]>();
  samples.forEach((sample) => {
    findAspects(sample).forEach((aspect) => {
      const key = `${aspect.from}|${aspect.to}|${aspect.type}`;
      observations.set(key, [...(observations.get(key) ?? []), aspect]);
    });
  });
  return [...observations.values()]
    .filter((entries) => entries.length >= threshold)
    .map((entries) => ({
      ...entries[0],
      angle: entries.reduce((sum, entry) => sum + entry.angle, 0) / entries.length,
      orb: entries.reduce((sum, entry) => sum + entry.orb, 0) / entries.length,
    }))
    .sort((a, b) => a.orb - b.orb);
}

export function dateInTimeZone(value: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(value);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

export async function calculateDayPlanetarySamples(input: { date: string; timeZone: string; sampleCount?: number }) {
  return samplesAcrossLocalDate(input.date, input.timeZone, input.sampleCount ?? 5);
}

export async function calculateNatalChart(input: {
  date: string;
  time: string;
  timeZone: string;
  latitude: number;
  longitude: number;
}): Promise<NatalChart> {
  const utc = localCivilTimeToUtc(input.date, input.time, input.timeZone);
  const { engine, SE } = await getBrowserEngine();
  const jdUt = julianDayForUtc(engine, utc);
  const houses = engine.houses(jdUt, input.latitude, input.longitude, SE.HSYS.PORPHYRIUS);
  const cusps = houses.cusps.slice(1, 13).map(normalizeDegrees);
  const exactPositions = positionsAtJulianDay(engine, SE, jdUt);
  const planets = exactPositions.map((planet) => ({ ...planet, house: houseForLongitude(planet.longitude, cusps), uncertaintyDegrees: 0, signStable: true }));
  return {
    mode: "timed",
    birthTimeKnown: true,
    zodiac: "Tropical",
    houseSystem: "Porphyry",
    swissVersion: engine.version(),
    jdUt,
    utcIso: utc.toISOString(),
    cusps,
    ascendant: normalizeDegrees(houses.ascmc[0]),
    midheaven: normalizeDegrees(houses.ascmc[1]),
    descendant: normalizeDegrees(houses.ascmc[0] + 180),
    imumCoeli: normalizeDegrees(houses.ascmc[1] + 180),
    planets,
    aspects: findAspects(planets),
    samples: [exactPositions],
  };
}

export async function calculateDateOnlyNatalChart(input: {
  date: string;
  timeZone: string;
}): Promise<NatalChart> {
  const samples = await samplesAcrossLocalDate(input.date, input.timeZone, 25);
  const { engine } = await getBrowserEngine();
  return {
    mode: "date-only",
    birthTimeKnown: false,
    zodiac: "Tropical",
    houseSystem: null,
    swissVersion: engine.version(),
    jdUt: null,
    utcIso: null,
    cusps: [],
    ascendant: null,
    midheaven: null,
    descendant: null,
    imumCoeli: null,
    planets: representativePlanets(samples),
    aspects: consensusAspects(samples),
    samples,
  };
}
