import type { Title } from "./catalog";

/** One title's entry in src/data/details.json, written by scripts/fetch-details.mjs from OMDb. */
export interface Detail {
  imdb: string;
  rating: string | null;
  votes: string | null;
  metascore: string | null;
  rottenTomatoes: string | null;
  rated: string | null;
  runtime: string | null;
  genre: string | null;
  director: string | null;
  writer: string | null;
  actors: string | null;
  plot: string | null;
  awards: string | null;
  /** Set for "(Season N)" entries: the season, and the average IMDb rating of its episodes. */
  season?: number;
  seasonRating?: string | null;
  ratedEpisodes?: number;
  /** For series with an episode list: IMDb rating and id per episode number. */
  episodes?: Record<string, { r: string | null; id: string }>;
}
export interface Details {
  /** Day the data was fetched, YYYY-MM-DD. */
  fetched: string;
  titles: Record<string, Detail>;
}

let pending: Promise<Details> | null = null;
/** Loads details.json on first use (it is a separate chunk, so the first page load stays small). */
export function loadDetails(): Promise<Details> {
  pending ??= import("@/data/details.json")
    .then((m) => m.default as unknown as Details)
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}

/** The title's IMDb page (a season's episode list for season entries), or an IMDb search. */
export function imdbUrl(t: Title, d?: Detail) {
  if (!d) return `https://www.imdb.com/find/?q=${encodeURIComponent(t.title)}`;
  return d.season
    ? `https://www.imdb.com/title/${d.imdb}/episodes/?season=${d.season}`
    : `https://www.imdb.com/title/${d.imdb}/`;
}

/** "1,253,608" -> "1.3M". */
export function compactVotes(v: string | null) {
  const n = v ? Number(v.replace(/,/g, "")) : NaN;
  return Number.isFinite(n) ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n) : null;
}
