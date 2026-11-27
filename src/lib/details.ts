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

export interface AwardInfo {
  raw: string;
  oscarWins: number;
  emmyWins: number;
  oscarNoms: number;
  emmyNoms: number;
  otherWins: number;
  otherNoms: number;
}

/** Parses OMDb's `awards` string into Oscar/Emmy wins, Oscar/Emmy nominations, and remaining wins/nominations. */
export function parseAwards(raw: string | null | undefined): AwardInfo | null {
  if (!raw || raw === "N/A") return null;
  const pick = (re: RegExp) => {
    const m = raw.match(re);
    return m ? parseInt(m[1], 10) : 0;
  };
  const oscarWins = pick(/Won (\d+) Oscars?/i);
  const emmyWins = pick(/Won (\d+) Primetime Emmys?/i);
  const oscarNoms = pick(/Nominated for (\d+) Oscars?/i);
  const emmyNoms = pick(/Nominated for (\d+) Primetime Emmys?/i);
  const totalWins = pick(/(\d+) wins?/i);
  const totalNoms = pick(/(\d+) nominations?/i);
  const otherWins = Math.max(0, totalWins - oscarWins - emmyWins);
  const otherNoms = Math.max(0, totalNoms - oscarNoms - emmyNoms);
  if (!oscarWins && !emmyWins && !oscarNoms && !emmyNoms && !otherWins && !otherNoms) return null;
  return { raw, oscarWins, emmyWins, oscarNoms, emmyNoms, otherWins, otherNoms };
}
