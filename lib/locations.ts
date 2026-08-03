export type BirthLocation = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  aliases?: string[];
  population?: number;
};

export type CompactBirthLocationRow = readonly [
  geonameId: number,
  name: string,
  asciiName: string,
  countryCode: string,
  admin1Code: string,
  latitude: number,
  longitude: number,
  timeZone: string,
  population: number,
];

export const CITY_INDEX_PLACE_COUNT = 140_875;

export const BIRTH_LOCATIONS: BirthLocation[] = [
  { id: "south-san-francisco", label: "South San Francisco, California, USA", latitude: 37.6547, longitude: -122.4077, timeZone: "America/Los_Angeles", aliases: ["south city", "ssf"] },
  { id: "san-leandro", label: "San Leandro, California, USA", latitude: 37.72493, longitude: -122.15608, timeZone: "America/Los_Angeles" },
  { id: "san-francisco", label: "San Francisco, California, USA", latitude: 37.7749, longitude: -122.4194, timeZone: "America/Los_Angeles", aliases: ["san fran", "sf"] },
  { id: "daly-city", label: "Daly City, California, USA", latitude: 37.6879, longitude: -122.4702, timeZone: "America/Los_Angeles" },
  { id: "oakland", label: "Oakland, California, USA", latitude: 37.8044, longitude: -122.2712, timeZone: "America/Los_Angeles" },
  { id: "san-jose", label: "San Jose, California, USA", latitude: 37.3382, longitude: -121.8863, timeZone: "America/Los_Angeles" },
  { id: "sacramento", label: "Sacramento, California, USA", latitude: 38.5816, longitude: -121.4944, timeZone: "America/Los_Angeles" },
  { id: "los-angeles", label: "Los Angeles, California, USA", latitude: 34.0522, longitude: -118.2437, timeZone: "America/Los_Angeles", aliases: ["la"] },
  { id: "seattle", label: "Seattle, Washington, USA", latitude: 47.6062, longitude: -122.3321, timeZone: "America/Los_Angeles" },
  { id: "honolulu", label: "Honolulu, Hawaii, USA", latitude: 21.3099, longitude: -157.8581, timeZone: "Pacific/Honolulu" },
  { id: "chicago", label: "Chicago, Illinois, USA", latitude: 41.8781, longitude: -87.6298, timeZone: "America/Chicago" },
  { id: "new-york", label: "New York, New York, USA", latitude: 40.7128, longitude: -74.006, timeZone: "America/New_York", aliases: ["new york city", "nyc"] },
  { id: "boston", label: "Boston, Massachusetts, USA", latitude: 42.3601, longitude: -71.0589, timeZone: "America/New_York" },
  { id: "miami", label: "Miami, Florida, USA", latitude: 25.7617, longitude: -80.1918, timeZone: "America/New_York" },
  { id: "mexico-city", label: "Mexico City, Mexico", latitude: 19.4326, longitude: -99.1332, timeZone: "America/Mexico_City" },
  { id: "sao-paulo", label: "São Paulo, Brazil", latitude: -23.5505, longitude: -46.6333, timeZone: "America/Sao_Paulo" },
  { id: "london", label: "London, United Kingdom", latitude: 51.5074, longitude: -0.1278, timeZone: "Europe/London" },
  { id: "lisbon", label: "Lisbon, Portugal", latitude: 38.7223, longitude: -9.1393, timeZone: "Europe/Lisbon" },
  { id: "paris", label: "Paris, France", latitude: 48.8566, longitude: 2.3522, timeZone: "Europe/Paris" },
  { id: "madrid", label: "Madrid, Spain", latitude: 40.4168, longitude: -3.7038, timeZone: "Europe/Madrid" },
  { id: "rome", label: "Rome, Italy", latitude: 41.9028, longitude: 12.4964, timeZone: "Europe/Rome" },
  { id: "berlin", label: "Berlin, Germany", latitude: 52.52, longitude: 13.405, timeZone: "Europe/Berlin" },
  { id: "manila", label: "Manila, Philippines", latitude: 14.5995, longitude: 120.9842, timeZone: "Asia/Manila" },
  { id: "cebu", label: "Cebu City, Philippines", latitude: 10.3157, longitude: 123.8854, timeZone: "Asia/Manila" },
  { id: "tokyo", label: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503, timeZone: "Asia/Tokyo" },
  { id: "seoul", label: "Seoul, South Korea", latitude: 37.5665, longitude: 126.978, timeZone: "Asia/Seoul" },
  { id: "beijing", label: "Beijing, China", latitude: 39.9042, longitude: 116.4074, timeZone: "Asia/Shanghai" },
  { id: "hong-kong", label: "Hong Kong", latitude: 22.3193, longitude: 114.1694, timeZone: "Asia/Hong_Kong" },
  { id: "singapore", label: "Singapore", latitude: 1.3521, longitude: 103.8198, timeZone: "Asia/Singapore" },
  { id: "delhi", label: "Delhi, India", latitude: 28.6139, longitude: 77.209, timeZone: "Asia/Kolkata" },
  { id: "dubai", label: "Dubai, United Arab Emirates", latitude: 25.2048, longitude: 55.2708, timeZone: "Asia/Dubai" },
  { id: "nairobi", label: "Nairobi, Kenya", latitude: -1.2921, longitude: 36.8219, timeZone: "Africa/Nairobi" },
  { id: "johannesburg", label: "Johannesburg, South Africa", latitude: -26.2041, longitude: 28.0473, timeZone: "Africa/Johannesburg" },
  { id: "sydney", label: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney" },
  { id: "auckland", label: "Auckland, New Zealand", latitude: -36.8509, longitude: 174.7645, timeZone: "Pacific/Auckland" },
];

const US_STATE_ABBREVIATIONS: Record<string, string> = {
  California: "CA",
  Washington: "WA",
  Hawaii: "HI",
  Illinois: "IL",
  "New York": "NY",
  Massachusetts: "MA",
  Florida: "FL",
};

const REGION_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

function countryDisplayName(countryCode: string) {
  if (countryCode === "US") return "USA";
  return REGION_NAMES.of(countryCode) ?? countryCode;
}

function expandedLocationLabel(name: string, countryCode: string, admin1Code: string) {
  if (countryCode === "US" && admin1Code) return `${name}, ${admin1Code}, USA`;
  return `${name}, ${countryDisplayName(countryCode)}`;
}

export function expandBirthLocationRows(rows: readonly CompactBirthLocationRow[]): BirthLocation[] {
  return rows.map(([geonameId, name, asciiName, countryCode, admin1Code, latitude, longitude, timeZone, population]) => ({
    id: `geonames-${geonameId}`,
    label: expandedLocationLabel(name, countryCode, admin1Code),
    latitude,
    longitude,
    timeZone,
    population,
    aliases: asciiName && asciiName !== name ? [asciiName] : undefined,
  }));
}

export function locationDisplayLabel(location: BirthLocation) {
  const parts = location.label.split(", ");
  if (parts.at(-1) === "USA" && parts.length >= 3) {
    const state = parts.at(-2) ?? "";
    return `${parts.slice(0, -2).join(", ")}, ${US_STATE_ABBREVIATIONS[state] ?? state}`;
  }
  return location.label;
}

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function birthLocationShardKey(value: string) {
  const query = normalizeSearchText(value);
  return query.length >= 2 ? query.slice(0, 2) : null;
}

export function birthLocationShardUrl(value: string) {
  const key = birthLocationShardKey(value);
  return key ? `/data/locations/${key}.json` : null;
}

export function mergeBirthLocations(...groups: readonly BirthLocation[][]) {
  const seen = new Set<string>();
  const merged: BirthLocation[] = [];
  for (const location of groups.flat()) {
    const key = normalizeSearchText(locationDisplayLabel(location));
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(location);
  }
  return merged;
}

function locationSearchScore(location: BirthLocation, query: string) {
  const full = normalizeSearchText(location.label);
  const short = normalizeSearchText(locationDisplayLabel(location));
  const aliases = (location.aliases ?? []).map(normalizeSearchText);

  if (short === query || full === query || aliases.includes(query)) return 0;
  if (short.startsWith(query)) return 1;
  if (full.startsWith(query)) return 2;
  if (aliases.some((alias) => alias.startsWith(query))) return 3;

  const queryTokens = query.split(" ").filter(Boolean);
  const words = `${short} ${full} ${aliases.join(" ")}`.split(" ").filter(Boolean);
  if (queryTokens.every((token) => words.some((word) => word.startsWith(token)))) {
    return 10 + queryTokens.reduce((total, token) => total + words.findIndex((word) => word.startsWith(token)), 0);
  }
  if (short.includes(query) || full.includes(query) || aliases.some((alias) => alias.includes(query))) return 30;
  return Number.POSITIVE_INFINITY;
}

export function searchBirthLocations(value: string, limit = 6, locations: readonly BirthLocation[] = BIRTH_LOCATIONS) {
  const query = normalizeSearchText(value);
  if (!query) return locations.slice(0, limit);

  return locations
    .map((location, order) => ({ location, order, score: locationSearchScore(location, query) }))
    .filter((result) => Number.isFinite(result.score))
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map((result) => result.location);
}
