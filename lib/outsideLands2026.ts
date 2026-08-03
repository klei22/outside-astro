export type MusicThemeKey = "love" | "connection" | "transformation";

export const MUSIC_MOODS = [
  "romantic", "intimate", "dreamy", "lyrical", "energetic",
  "rhythmic", "intense", "expansive", "experimental", "grounded",
] as const;

export type MusicMood = (typeof MUSIC_MOODS)[number];
export type MusicMoodVector = Record<MusicMood, number>;

export type FestivalPerformance = {
  start: string;
  end: string;
  stage: string;
};

export type FestivalArtist = {
  artistId: number;
  name: string;
  imagePath: string;
  jambaseUrl: string;
  qrCodePath: string;
  sound: string;
  genres: string[];
  moods: Partial<MusicMoodVector>;
  categories: Record<MusicThemeKey, number>;
  elements: Array<"fire" | "earth" | "air" | "water">;
  performances: FestivalPerformance[];
};

export const OUTSIDE_LANDS_2026 = {
  timeZone: "America/Los_Angeles",
  verifiedAt: "2026-08-02",
  officialScheduleUrl: "https://sfoutsidelands.com/schedule/",
} as const;

export const FESTIVAL_ARTISTS: FestivalArtist[] = [
  {
    artistId: 19866, name: "Charli XCX", imagePath: "/artists/charli-xcx.jpg",
    jambaseUrl: "https://www.jambase.com/band/charli-xcx", qrCodePath: "/jambase-qr/charli-xcx.png",
    sound: "bold, high-contrast pop that turns friction into motion",
    genres: ["pop", "electronic"],
    moods: { energetic: 1, rhythmic: .9, experimental: .95, intense: .75, expansive: .7 },
    categories: { love: .55, connection: .45, transformation: 1 }, elements: ["fire", "air"],
    performances: [{ start: "2026-08-07T20:40:00-07:00", end: "2026-08-07T22:00:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19868, name: "RÜFÜS DU SOL", imagePath: "/artists/rufus-du-sol.jpg",
    jambaseUrl: "https://www.jambase.com/band/rufus-du-sol", qrCodePath: "/jambase-qr/rufus-du-sol.png",
    sound: "immersive electronic music with a spacious emotional lift",
    genres: ["electronic", "dance"],
    moods: { dreamy: .9, expansive: 1, rhythmic: .9, intimate: .65, energetic: .75 },
    categories: { love: .6, connection: .72, transformation: .92 }, elements: ["water", "air"],
    performances: [{ start: "2026-08-09T20:25:00-07:00", end: "2026-08-09T21:55:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19956, name: "The Strokes", imagePath: "/artists/the-strokes.jpg",
    jambaseUrl: "https://www.jambase.com/band/the-strokes", qrCodePath: "/jambase-qr/the-strokes.png",
    sound: "lean, kinetic guitar music with cool-edged momentum",
    genres: ["indie rock", "rock"],
    moods: { energetic: .85, rhythmic: .7, grounded: .72, intense: .65, lyrical: .55 },
    categories: { love: .35, connection: .55, transformation: .72 }, elements: ["fire", "earth"],
    performances: [{ start: "2026-08-08T20:35:00-07:00", end: "2026-08-08T21:55:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19869, name: "The xx", imagePath: "/artists/the-xx.jpg",
    jambaseUrl: "https://www.jambase.com/band/the-xx", qrCodePath: "/jambase-qr/the-xx.png",
    sound: "spacious, intimate indie pop built around closeness and restraint",
    genres: ["indie pop", "electronic"],
    moods: { intimate: 1, romantic: .82, dreamy: .9, lyrical: .72, rhythmic: .55 },
    categories: { love: .82, connection: 1, transformation: .58 }, elements: ["water", "air"],
    performances: [{ start: "2026-08-08T20:10:00-07:00", end: "2026-08-08T21:25:00-07:00", stage: "Twin Peaks" }],
  },
  {
    artistId: 19873, name: "Turnstile", imagePath: "/artists/turnstile.jpg",
    jambaseUrl: "https://www.jambase.com/band/turnstile", qrCodePath: "/jambase-qr/turnstile.png",
    sound: "cathartic, physical rock for releasing pressure and starting again",
    genres: ["hardcore", "alternative rock"],
    moods: { energetic: 1, intense: 1, rhythmic: .88, expansive: .7, experimental: .55 },
    categories: { love: .2, connection: .58, transformation: 1 }, elements: ["fire", "earth"],
    performances: [{ start: "2026-08-07T19:20:00-07:00", end: "2026-08-07T20:20:00-07:00", stage: "Sutro" }],
  },
  {
    artistId: 19874, name: "Labrinth", imagePath: "/artists/labrinth.jpg",
    jambaseUrl: "https://www.jambase.com/band/labrinth", qrCodePath: "/jambase-qr/labrinth.png",
    sound: "cinematic soul and electronics with dramatic emotional scale",
    genres: ["alternative R&B", "electronic"],
    moods: { expansive: 1, intimate: .8, intense: .8, dreamy: .78, experimental: .75 },
    categories: { love: .72, connection: .85, transformation: .85 }, elements: ["water", "fire"],
    performances: [{ start: "2026-08-07T18:30:00-07:00", end: "2026-08-07T19:40:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19959, name: "PinkPantheress", imagePath: "/artists/pinkpantheress.jpg",
    jambaseUrl: "https://www.jambase.com/band/pinkpantheress", qrCodePath: "/jambase-qr/pinkpantheress.png",
    sound: "bittersweet, quicksilver pop where intimacy meets club rhythm",
    genres: ["pop", "electronic"],
    moods: { romantic: .78, intimate: .82, rhythmic: .92, experimental: .78, lyrical: .68 },
    categories: { love: .82, connection: .8, transformation: .62 }, elements: ["air", "water"],
    performances: [{ start: "2026-08-08T20:45:00-07:00", end: "2026-08-08T21:45:00-07:00", stage: "Sutro" }],
  },
  {
    artistId: 19877, name: "Dijon", imagePath: "/artists/dijon.jpg",
    jambaseUrl: "https://www.jambase.com/band/dijon", qrCodePath: "/jambase-qr/dijon.png",
    sound: "raw, tender art-soul that lets imperfect feelings stay audible",
    genres: ["alternative R&B", "art soul"],
    moods: { intimate: 1, romantic: .88, lyrical: .85, experimental: .68, intense: .62 },
    categories: { love: 1, connection: .92, transformation: .58 }, elements: ["water", "earth"],
    performances: [{ start: "2026-08-08T18:30:00-07:00", end: "2026-08-08T19:20:00-07:00", stage: "Twin Peaks" }],
  },
  {
    artistId: 19879, name: "Death Cab for Cutie", imagePath: "/artists/death-cab-for-cutie.jpg",
    jambaseUrl: "https://www.jambase.com/band/death-cab-for-cutie", qrCodePath: "/jambase-qr/death-cab-for-cutie.png",
    sound: "reflective indie rock for memory, distance, and shared history",
    genres: ["indie rock"],
    moods: { lyrical: 1, intimate: .9, grounded: .75, romantic: .68, dreamy: .55 },
    categories: { love: .75, connection: .95, transformation: .62 }, elements: ["water", "earth"],
    performances: [
      { start: "2026-08-09T12:40:00-07:00", end: "2026-08-09T13:30:00-07:00", stage: "Sutro" },
      { start: "2026-08-09T20:25:00-07:00", end: "2026-08-09T21:40:00-07:00", stage: "Sutro" },
    ],
  },
  {
    artistId: 19880, name: "Ethel Cain", imagePath: "/artists/ethel-cain.jpg",
    jambaseUrl: "https://www.jambase.com/band/ethel-cain", qrCodePath: "/jambase-qr/ethel-cain.png",
    sound: "slow-burning, atmospheric songwriting for shadow and release",
    genres: ["alternative", "ambient"],
    moods: { intense: 1, dreamy: .95, intimate: .85, lyrical: .85, expansive: .7 },
    categories: { love: .62, connection: .72, transformation: 1 }, elements: ["water", "earth"],
    performances: [{ start: "2026-08-08T17:20:00-07:00", end: "2026-08-08T18:20:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19887, name: "Lucy Dacus", imagePath: "/artists/lucy-dacus.jpg",
    jambaseUrl: "https://www.jambase.com/band/lucy-dacus", qrCodePath: "/jambase-qr/lucy-dacus.png",
    sound: "precise, intimate songwriting about attachment and self-knowledge",
    genres: ["indie rock", "singer-songwriter"],
    moods: { lyrical: 1, intimate: .95, romantic: .78, grounded: .72, intense: .5 },
    categories: { love: .88, connection: 1, transformation: .62 }, elements: ["water", "earth"],
    performances: [{ start: "2026-08-08T16:00:00-07:00", end: "2026-08-08T16:50:00-07:00", stage: "Lands End" }],
  },
  {
    artistId: 19884, name: "Mariah the Scientist", imagePath: "/artists/mariah-the-scientist.jpg",
    jambaseUrl: "https://www.jambase.com/band/mariah-the-scientist", qrCodePath: "/jambase-qr/mariah-the-scientist.png",
    sound: "vulnerable contemporary R&B focused on desire and emotional stakes",
    genres: ["R&B"],
    moods: { romantic: 1, intimate: .92, lyrical: .72, rhythmic: .62, intense: .58 },
    categories: { love: 1, connection: .88, transformation: .48 }, elements: ["water", "earth"],
    performances: [{ start: "2026-08-09T18:50:00-07:00", end: "2026-08-09T19:50:00-07:00", stage: "Twin Peaks" }],
  },
  {
    artistId: 19894, name: "Tinashe", imagePath: "/artists/tinashe.jpg",
    jambaseUrl: "https://www.jambase.com/band/tinashe", qrCodePath: "/jambase-qr/tinashe.png",
    sound: "sleek, sensual R&B and pop with agile rhythmic detail",
    genres: ["R&B", "pop"],
    moods: { romantic: .9, rhythmic: 1, energetic: .78, experimental: .72, intimate: .62 },
    categories: { love: .95, connection: .72, transformation: .68 }, elements: ["air", "fire"],
    performances: [{ start: "2026-08-07T17:10:00-07:00", end: "2026-08-07T18:00:00-07:00", stage: "Twin Peaks" }],
  },
  {
    artistId: 19926, name: "Silvana Estrada", imagePath: "/artists/silvana-estrada.jpg",
    jambaseUrl: "https://www.jambase.com/band/silvana-estrada", qrCodePath: "/jambase-qr/silvana-estrada.png",
    sound: "acoustic emotional clarity carried by voice, space, and lyrical detail",
    genres: ["folk", "singer-songwriter"],
    moods: { intimate: 1, lyrical: 1, romantic: .8, grounded: .82, dreamy: .55 },
    categories: { love: .85, connection: 1, transformation: .58 }, elements: ["water", "earth"],
    performances: [{ start: "2026-08-08T17:45:00-07:00", end: "2026-08-08T18:25:00-07:00", stage: "Panhandle" }],
  },
  {
    artistId: 19891, name: "Lane 8", imagePath: "/artists/lane-8.jpg",
    jambaseUrl: "https://www.jambase.com/band/lane-8", qrCodePath: "/jambase-qr/lane-8.png",
    sound: "patient melodic house for sustained focus and gentle expansion",
    genres: ["melodic house", "electronic"],
    moods: { dreamy: 1, expansive: .9, rhythmic: .85, grounded: .68, intimate: .58 },
    categories: { love: .52, connection: .72, transformation: .82 }, elements: ["air", "water"],
    performances: [{ start: "2026-08-08T20:25:00-07:00", end: "2026-08-08T21:55:00-07:00", stage: "SOMA" }],
  },
  {
    artistId: 19875, name: "Empire Of The Sun", imagePath: "/artists/empire-of-the-sun.jpg",
    jambaseUrl: "https://www.jambase.com/band/empire-of-the-sun", qrCodePath: "/jambase-qr/empire-of-the-sun.png",
    sound: "radiant synth-pop with theatrical, horizon-widening energy",
    genres: ["synth-pop", "electronic"],
    moods: { expansive: 1, dreamy: .88, energetic: .82, experimental: .72, romantic: .52 },
    categories: { love: .48, connection: .62, transformation: .9 }, elements: ["fire", "air"],
    performances: [{ start: "2026-08-09T18:45:00-07:00", end: "2026-08-09T19:45:00-07:00", stage: "Lands End" }],
  },
];
