import {
  majorAspectBetween,
  signOf,
  type AspectName,
  type EphemerisPlanet,
  type NatalChart,
  type PlanetName,
} from "@/lib/astro";
import {
  FESTIVAL_ARTISTS,
  MUSIC_MOODS,
  type FestivalArtist,
  type MusicMood,
  type MusicMoodVector,
  type MusicThemeKey,
} from "@/lib/outsideLands2026";
import {
  lyricExcerptsForTheme,
  type FestivalLyricExcerpt,
} from "@/lib/outsideLandsLyrics";

type ThemeWeights = {
  transit: Partial<Record<PlanetName, number>>;
  natal: Partial<Record<PlanetName, number>>;
};

export type MusicEvidence = {
  transit: PlanetName;
  natal: PlanetName;
  aspect: AspectName;
  orb: number;
  strength: number;
};

export type MusicThemeResult = {
  key: MusicThemeKey;
  label: string;
  index: number;
  level: "Quiet" | "Present" | "Highlighted" | "Strong" | "Peak";
  tone: "supportive" | "mixed" | "cathartic";
  summary: string;
  cue: string;
  evidence: MusicEvidence | null;
};

export type MusicArtistRecommendation = {
  themeKey: MusicThemeKey;
  artist: FestivalArtist;
  matchScore: number;
  lyric: FestivalLyricExcerpt;
};

export type MusicAstrologyResult = {
  date: string;
  themes: MusicThemeResult[];
  strongestTheme: MusicThemeResult;
  topMoods: MusicMood[];
  resonanceSummary: string;
  recommendations: MusicArtistRecommendation[];
  featuredRecommendation: MusicArtistRecommendation;
  artist: FestivalArtist;
  artistMatchScore: number;
};

const THEME_WEIGHTS: Record<MusicThemeKey, ThemeWeights> = {
  love: {
    transit: { Venus: 1, Mars: .8, Jupiter: .55, Moon: .4 },
    natal: { Venus: 1, Mars: .85, Moon: .7, Sun: .35 },
  },
  connection: {
    transit: { Moon: 1, Venus: .9, Mercury: .75, Saturn: .45, Jupiter: .4 },
    natal: { Moon: 1, Venus: .85, Mercury: .8, Sun: .35 },
  },
  transformation: {
    transit: { Pluto: 1, Uranus: .95, Saturn: .85, Jupiter: .55, Mars: .4 },
    natal: { Sun: 1, Moon: .9, Mars: .65, Mercury: .55, Venus: .5 },
  },
};

const ASPECT_SALIENCE: Record<AspectName, number> = {
  Conjunction: 1,
  Opposition: .9,
  Square: .85,
  Trine: .8,
  Sextile: .65,
};

const ASPECT_TONE: Record<AspectName, number> = {
  Trine: 1,
  Sextile: .7,
  Conjunction: .2,
  Opposition: -.65,
  Square: -1,
};

const PLANET_MOODS: Record<PlanetName, Partial<MusicMoodVector>> = {
  Sun: { energetic: .65, expansive: .7, intense: .25 },
  Moon: { intimate: 1, dreamy: .72, romantic: .38 },
  Mercury: { lyrical: 1, experimental: .55, rhythmic: .35 },
  Venus: { romantic: 1, intimate: .72, dreamy: .55 },
  Mars: { energetic: 1, rhythmic: .85, intense: .8 },
  Jupiter: { expansive: 1, energetic: .55, lyrical: .25 },
  Saturn: { grounded: 1, intense: .35, rhythmic: .25 },
  Uranus: { experimental: 1, energetic: .55, intense: .35 },
  Neptune: { dreamy: 1, intimate: .45, expansive: .42 },
  Pluto: { intense: 1, experimental: .4, grounded: .3 },
};

const ELEMENT_MOODS: Record<"fire" | "earth" | "air" | "water", Partial<MusicMoodVector>> = {
  fire: { energetic: .7, expansive: .55, intense: .3 },
  earth: { grounded: .7, rhythmic: .45, romantic: .28 },
  air: { lyrical: .65, experimental: .55, rhythmic: .28 },
  water: { intimate: .7, dreamy: .62, romantic: .38 },
};

function emptyMoodVector(): MusicMoodVector {
  return Object.fromEntries(MUSIC_MOODS.map((mood) => [mood, 0])) as MusicMoodVector;
}

function addMood(target: MusicMoodVector, source: Partial<MusicMoodVector>, weight = 1) {
  MUSIC_MOODS.forEach((mood) => { target[mood] += (source[mood] ?? 0) * weight; });
}

function signElement(longitude: number): "fire" | "earth" | "air" | "water" {
  const index = Math.floor((((longitude % 360) + 360) % 360) / 30);
  return (["fire", "earth", "air", "water"] as const)[index % 4];
}

function natalMoodProfile(samples: EphemerisPlanet[][]) {
  const mood = emptyMoodVector();
  samples.forEach((sample) => {
    sample.forEach((planet) => {
      addMood(mood, PLANET_MOODS[planet.name], 1 / samples.length);
      addMood(mood, ELEMENT_MOODS[signElement(planet.longitude)], .42 / samples.length);
    });
  });
  const maximum = Math.max(...Object.values(mood), 1);
  MUSIC_MOODS.forEach((key) => { mood[key] /= maximum; });
  return mood;
}

type PairSignal = MusicEvidence & { tone: number };

function pairSignal(
  natalSamples: EphemerisPlanet[][],
  dailySamples: EphemerisPlanet[][],
  transitName: PlanetName,
  natalName: PlanetName,
  transitWeight: number,
  natalWeight: number,
): PairSignal | null {
  const perDay = dailySamples.map((daily) => {
    const transit = daily.find((planet) => planet.name === transitName);
    if (!transit) return { strength: 0, tone: 0, aspects: [] as Array<{ aspect: AspectName; orb: number; strength: number }> };
    const observations = natalSamples.map((natalSample) => {
      const natal = natalSample.find((planet) => planet.name === natalName);
      if (!natal) return null;
      const aspect = majorAspectBetween(transit, natal);
      if (!aspect) return null;
      const closeness = Math.max(0, 1 - aspect.orb / aspect.allowedOrb) ** 2;
      const strength = ASPECT_SALIENCE[aspect.type] * closeness * transitWeight * natalWeight;
      return { aspect: aspect.type, orb: aspect.orb, strength };
    }).filter((entry): entry is { aspect: AspectName; orb: number; strength: number } => Boolean(entry));
    const strength = observations.reduce((sum, item) => sum + item.strength, 0) / natalSamples.length;
    const tone = observations.reduce((sum, item) => sum + ASPECT_TONE[item.aspect] * item.strength, 0) / Math.max(observations.reduce((sum, item) => sum + item.strength, 0), .00001);
    return { strength, tone, aspects: observations };
  });

  const strongest = Math.max(...perDay.map((day) => day.strength));
  const mean = perDay.reduce((sum, day) => sum + day.strength, 0) / perDay.length;
  const strength = .65 * strongest + .35 * mean;
  if (strength <= 0) return null;

  const aspectWeights = new Map<AspectName, number>();
  let weightedOrb = 0;
  let totalObservationStrength = 0;
  perDay.forEach((day) => day.aspects.forEach((item) => {
    aspectWeights.set(item.aspect, (aspectWeights.get(item.aspect) ?? 0) + item.strength);
    weightedOrb += item.orb * item.strength;
    totalObservationStrength += item.strength;
  }));
  const aspect = [...aspectWeights.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  if (!aspect) return null;
  const toneWeight = perDay.reduce((sum, day) => sum + day.tone * day.strength, 0) / Math.max(perDay.reduce((sum, day) => sum + day.strength, 0), .00001);
  return {
    transit: transitName,
    natal: natalName,
    aspect,
    orb: weightedOrb / Math.max(totalObservationStrength, .00001),
    strength,
    tone: toneWeight,
  };
}

function levelFor(index: number): MusicThemeResult["level"] {
  if (index >= 80) return "Peak";
  if (index >= 65) return "Strong";
  if (index >= 45) return "Highlighted";
  if (index >= 25) return "Present";
  return "Quiet";
}

function toneFor(value: number): MusicThemeResult["tone"] {
  if (value > .24) return "supportive";
  if (value < -.24) return "cathartic";
  return "mixed";
}

function themeCopy(key: MusicThemeKey, tone: MusicThemeResult["tone"]) {
  const copy = {
    love: {
      supportive: ["Warmth and attraction have room to move naturally.", "Choose sensual, open-hearted music with an inviting pulse."],
      mixed: ["Desire is concentrated, with both invitation and complexity in the signal.", "Choose music that can hold sweetness and tension at once."],
      cathartic: ["Affection may arrive with sharper needs, boundaries, or longing.", "Choose emotionally direct music that gives the feeling somewhere to go."],
    },
    connection: {
      supportive: ["Listening and emotional reciprocity are easier to foreground.", "Choose intimate vocals, lyrical detail, and spacious arrangements."],
      mixed: ["Connection is active, but it may take patience to name what matters.", "Choose layered music that rewards close attention."],
      cathartic: ["Old attachment patterns or unsaid feelings may feel louder today.", "Choose reflective music that makes room for honesty without forcing closure."],
    },
    transformation: {
      supportive: ["Change has momentum without needing to become dramatic.", "Choose expansive or experimental music that opens a new perspective."],
      mixed: ["A turning-point feeling is present, though its direction is still forming.", "Choose music that moves between restraint and release."],
      cathartic: ["Pressure for change is the strongest part of today’s pattern.", "Choose intense, physical, or cinematic music that supports release and renewal."],
    },
  } as const;
  return copy[key][tone];
}

function calculateTheme(key: MusicThemeKey, natalSamples: EphemerisPlanet[][], dailySamples: EphemerisPlanet[][]): MusicThemeResult {
  const weights = THEME_WEIGHTS[key];
  const signals: PairSignal[] = [];
  Object.entries(weights.transit).forEach(([transit, transitWeight]) => {
    Object.entries(weights.natal).forEach(([natal, natalWeight]) => {
      const signal = pairSignal(natalSamples, dailySamples, transit as PlanetName, natal as PlanetName, transitWeight, natalWeight);
      if (signal) signals.push(signal);
    });
  });
  signals.sort((a, b) => b.strength - a.strength || a.transit.localeCompare(b.transit) || a.natal.localeCompare(b.natal));
  const strongest = signals.slice(0, 3);
  const activation = 1 - strongest.reduce((remaining, signal, index) => remaining * (1 - signal.strength * [1, .65, .4][index]), 1);
  const index = Math.round(Math.max(0, Math.min(1, activation)) * 100);
  const toneValue = strongest.reduce((sum, signal) => sum + signal.tone * signal.strength, 0) / Math.max(strongest.reduce((sum, signal) => sum + signal.strength, 0), .00001);
  const tone = toneFor(toneValue);
  const [summary, cue] = themeCopy(key, tone);
  return {
    key,
    label: key === "love" ? "Love & affection" : key === "connection" ? "Emotional connection" : "Transformation & turning points",
    index,
    level: levelFor(index),
    tone,
    summary,
    cue,
    evidence: strongest[0] ? {
      transit: strongest[0].transit,
      natal: strongest[0].natal,
      aspect: strongest[0].aspect,
      orb: strongest[0].orb,
      strength: strongest[0].strength,
    } : null,
  };
}

function themeTarget(theme: MusicThemeResult) {
  const vector = emptyMoodVector();
  const positive: Record<MusicThemeKey, Partial<MusicMoodVector>> = {
    love: { romantic: 1, intimate: .8, dreamy: .55, rhythmic: .35 },
    connection: { intimate: 1, lyrical: .85, dreamy: .65, grounded: .4 },
    transformation: { intense: 1, energetic: .8, experimental: .75, expansive: .65 },
  };
  addMood(vector, positive[theme.key]);
  if (theme.tone === "cathartic") addMood(vector, { intense: .55, grounded: .25, lyrical: .2 });
  if (theme.tone === "supportive") addMood(vector, { dreamy: .25, expansive: .2, romantic: .15 });
  return vector;
}

function cosine(first: MusicMoodVector, second: Partial<MusicMoodVector>) {
  const dot = MUSIC_MOODS.reduce((sum, mood) => sum + first[mood] * (second[mood] ?? 0), 0);
  const a = Math.sqrt(MUSIC_MOODS.reduce((sum, mood) => sum + first[mood] ** 2, 0));
  const b = Math.sqrt(MUSIC_MOODS.reduce((sum, mood) => sum + (second[mood] ?? 0) ** 2, 0));
  return dot / Math.max(a * b, .00001);
}

function rankedArtistRecommendations(natal: NatalChart, profile: MusicMoodVector, theme: MusicThemeResult) {
  const target = emptyMoodVector();
  const themeMood = themeTarget(theme);
  const transitMood = theme.evidence ? PLANET_MOODS[theme.evidence.transit] : {};
  MUSIC_MOODS.forEach((mood) => {
    target[mood] = profile[mood] * .5 + themeMood[mood] * .35 + (transitMood[mood] ?? 0) * .15;
  });
  const sun = natal.planets.find((planet) => planet.name === "Sun")!;
  const element = signElement(sun.longitude);
  return lyricExcerptsForTheme(theme.key).map((lyric) => {
    const artist = FESTIVAL_ARTISTS.find((candidate) => candidate.artistId === lyric.artistId);
    if (!artist) return null;
    const similarity = cosine(target, artist.moods);
    const categoryFit = artist.categories[theme.key];
    const affinity = artist.elements.includes(element) ? 1 : .35;
    return {
      themeKey: theme.key,
      artist,
      lyric,
      matchScore: Math.round((similarity * .6 + categoryFit * .25 + affinity * .15) * 100),
    };
  }).filter((entry): entry is MusicArtistRecommendation => Boolean(entry))
    .sort((a, b) => b.matchScore - a.matchScore || b.artist.categories[theme.key] - a.artist.categories[theme.key] || a.artist.performances[0].start.localeCompare(b.artist.performances[0].start) || a.artist.name.localeCompare(b.artist.name));
}

export function createMusicAstrology(input: { natal: NatalChart; dailySamples: EphemerisPlanet[][]; date: string }): MusicAstrologyResult {
  const themes = (["love", "connection", "transformation"] as const)
    .map((key) => calculateTheme(key, input.natal.samples, input.dailySamples));
  const strongestTheme = [...themes].sort((a, b) => b.index - a.index || a.key.localeCompare(b.key))[0];
  const profile = natalMoodProfile(input.natal.samples);
  const topMoods = [...MUSIC_MOODS].sort((a, b) => profile[b] - profile[a] || a.localeCompare(b)).slice(0, 3);
  const rankedByTheme = new Map(themes.map((theme) => [theme.key, rankedArtistRecommendations(input.natal, profile, theme)]));
  const selectedByTheme = new Map<MusicThemeKey, MusicArtistRecommendation>();
  const usedArtistIds = new Set<number>();
  [...themes].sort((a, b) => b.index - a.index || a.key.localeCompare(b.key)).forEach((theme) => {
    const ranked = rankedByTheme.get(theme.key) ?? [];
    const selected = ranked.find((entry) => !usedArtistIds.has(entry.artist.artistId)) ?? ranked[0];
    if (!selected) throw new Error(`No reviewed artist recommendation is available for ${theme.label}.`);
    selectedByTheme.set(theme.key, selected);
    usedArtistIds.add(selected.artist.artistId);
  });
  const recommendations = themes.map((theme) => selectedByTheme.get(theme.key)!);
  const featuredRecommendation = selectedByTheme.get(strongestTheme.key)!;
  const evidence = strongestTheme.evidence
    ? `${strongestTheme.evidence.transit} ${strongestTheme.evidence.aspect.toLowerCase()} natal ${strongestTheme.evidence.natal}`
    : `${signOf(input.natal.planets.find((planet) => planet.name === "Sun")!.longitude).toLowerCase()} Sun signature`;
  return {
    date: input.date,
    themes,
    strongestTheme,
    topMoods,
    resonanceSummary: `Your strongest musical signature today is ${topMoods.join(", ")}. ${evidence} puts ${strongestTheme.label.toLowerCase()} in the foreground, so ${strongestTheme.cue.charAt(0).toLowerCase()}${strongestTheme.cue.slice(1)}`,
    recommendations,
    featuredRecommendation,
    artist: featuredRecommendation.artist,
    artistMatchScore: featuredRecommendation.matchScore,
  };
}
