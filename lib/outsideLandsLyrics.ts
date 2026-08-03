import type { MusicThemeKey } from "@/lib/outsideLands2026";

export type FestivalLyricExcerpt = {
  artistId: number;
  themeKey: MusicThemeKey;
  song: string;
  excerpt: string;
  spotifyUrl: string;
};

/**
 * Short, reviewed excerpts selected from the user-supplied Outside Lands
 * lyrics dataset. Every excerpt is ten words or fewer. The full lyrics file is
 * intentionally not shipped with the kiosk.
 */
export const FESTIVAL_LYRIC_EXCERPTS: readonly FestivalLyricExcerpt[] = [
  {
    artistId: 19877,
    themeKey: "love",
    song: "Skin",
    excerpt: "The weight of you close to me",
    spotifyUrl: "https://open.spotify.com/track/467t3218y3yihFcyDGWjr0",
  },
  {
    artistId: 19884,
    themeKey: "love",
    song: "Burning Blue",
    excerpt: "I can feel it in the air",
    spotifyUrl: "https://open.spotify.com/track/1WBD2KNkYu880G7ElAituh",
  },
  {
    artistId: 19894,
    themeKey: "love",
    song: "Needs",
    excerpt: "I'm just human, we all got needs",
    spotifyUrl: "https://open.spotify.com/track/6sg284TefDkBpFh0317Agp",
  },
  {
    artistId: 19869,
    themeKey: "connection",
    song: "Together",
    excerpt: "It's like you knew me",
    spotifyUrl: "https://open.spotify.com/track/15y44uyGiDqQWLlhc1Rj9l",
  },
  {
    artistId: 19887,
    themeKey: "connection",
    song: "Best Guess",
    excerpt: "You are my best guess at the future",
    spotifyUrl: "https://open.spotify.com/track/2u6VEZjUu5P3GVfUMDIIbu",
  },
  {
    artistId: 19926,
    themeKey: "connection",
    song: "Te Guardo",
    excerpt: "Te guardo un poquito de fe",
    spotifyUrl: "https://open.spotify.com/track/0MbiIQrfTj9U3MXzv3AsoK",
  },
  {
    artistId: 19866,
    themeKey: "transformation",
    song: "Apple",
    excerpt: "From all the things passed down",
    spotifyUrl: "https://open.spotify.com/track/19RybK6XDbAVpcdxSbZL1o",
  },
  {
    artistId: 19873,
    themeKey: "transformation",
    song: "SEEIN’ STARS",
    excerpt: "And now I'm seein' stars again",
    spotifyUrl: "https://open.spotify.com/track/2Z4nIITCxUoaZvFug5FxtO",
  },
  {
    artistId: 19880,
    themeKey: "transformation",
    song: "Sun Bleached Flies",
    excerpt: "I forgive it all as it comes back to me",
    spotifyUrl: "https://open.spotify.com/track/6fKIyDJHZ9m84jRhSmpuwS",
  },
] as const;

export function lyricExcerptsForTheme(themeKey: MusicThemeKey) {
  return FESTIVAL_LYRIC_EXCERPTS.filter((entry) => entry.themeKey === themeKey);
}
