import catalog from "@/data/catalog.json";
import episodes from "@/data/episodes.json";
import legacyIds from "@/data/legacy-ids.json";
import runtimes from "@/data/runtimes.json";

/** Date the catalog was last reviewed. Titles after this date count as "coming soon". */
export const TODAY = "2026-11-25";

export type Kind = "f" | "s";
/** [kind, title, release date, id]. The id is a fixed slug: it never changes, even if the title is renamed. */
export type RawTitle = [Kind, string, string, string];

export interface Group {
  id: string;
  n: string;
  d: string;
  /** "tv" marks legacy Marvel Television groups. */
  c?: string;
  /** 1 marks non-Marvel-Studios film groups (Fox, Sony, New Line). */
  ext?: number;
  i: RawTitle[];
}

export interface Title {
  id: string;
  kind: Kind;
  title: string;
  date: string;
  upcoming: boolean;
  group: Group;
  animated: boolean;
  special: boolean;
  /** Index into TIMELINE eras. */
  era: number;
  /** Position in story order (0-based). */
  order: number;
}

/** [episode number, name, air date, minutes] */
export type Episode = [number, string, string, number];

export const GROUPS = catalog.groups as unknown as Group[];
export const TIMELINE = catalog.timeline as unknown as [string, string, string[], number?][];
export const EPISODES = episodes as unknown as Record<string, Episode[]>;
export const RUNTIMES = runtimes as Record<string, number>;
const ANIMATED = new Set(catalog.animated as string[]);

const sortKey = (d: string) => (/^\d/.test(d) ? d : "9");
const ID_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function buildTitles(): Title[] {
  const out: Title[] = [];
  const seen = new Set<string>();
  for (const g of GROUPS) {
    const sorted = [...g.i].sort((a, b) => (sortKey(a[2]) < sortKey(b[2]) ? -1 : 1));
    sorted.forEach((x) => {
      const id = x[3];
      // Saved progress is keyed by these ids, so a missing or repeated id must stop the build.
      if (!id || !ID_RULE.test(id)) throw new Error(`catalog.json: "${x[1]}" needs an id (lowercase-slug) as its 4th field`);
      if (seen.has(id)) throw new Error(`catalog.json: id "${id}" is used twice`);
      seen.add(id);
      out.push({
        id,
        kind: x[0],
        title: x[1],
        date: x[2],
        upcoming: !/^\d/.test(x[2]) || x[2] > TODAY,
        group: g,
        animated: ANIMATED.has(x[1]),
        special: /special/i.test(x[1]),
        era: -1,
        order: -1,
      });
    });
  }
  const byTitle = new Map(out.map((t) => [t.title, t]));
  let n = 0;
  TIMELINE.forEach((era, ei) =>
    era[2].forEach((name) => {
      const t = byTitle.get(name);
      if (t) {
        t.era = ei;
        t.order = n++;
      }
    }),
  );
  for (const t of out) if (t.order < 0) { t.era = TIMELINE.length - 1; t.order = n++; }
  return out;
}

export const TITLES = buildTitles();
export const BY_ID: Record<string, Title> = Object.fromEntries(TITLES.map((t) => [t.id, t]));

/**
 * Until 2026-11-27 ids were positions ("p1-0" = first title of Phase 1 by date). This map turns
 * those old ids into the fixed ones; saved data in browsers and Firestore is moved over on load.
 * Old ids of titles removed earlier (such as "p5-9") are not in it, so their progress is dropped.
 */
const LEGACY_IDS = legacyIds as Record<string, string>;
const LEGACY_RULE = /^(p[1-6]|nf|tv|fox|sony|nl)-\d+$/;
export const isLegacyId = (id: string) => LEGACY_RULE.test(id);
/** The current id for a saved key: old positional ids are mapped, anything else is kept as is. */
export const currentId = (id: string) => (isLegacyId(id) ? LEGACY_IDS[id] ?? id : id);
/** Re-keys a record saved with old ids (progress, covers, images). Later entries win on a clash. */
export function migrateKeys<T>(rec: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(rec)) out[currentId(k)] = v;
  return out;
}
export const hasLegacyKeys = (rec: object | null | undefined) => Boolean(rec) && Object.keys(rec!).some(isLegacyId);
export const BY_TITLE: Record<string, Title> = Object.fromEntries(TITLES.map((t) => [t.title, t]));
export const MULTIVERSE_ERA = TIMELINE.findIndex((e) => e[0] === "Multiverse");
/** The "Multiverse" era from the sheet is folded into the next era in the timeline view. */
export const eraOf = (t: Title) => (t.era === MULTIVERSE_ERA ? MULTIVERSE_ERA + 1 : t.era);

/** Category used by the Type filter and card type labels. */
export type Category = "f" | "s" | "a" | "sp" | "o";
export function category(t: Title): Category {
  if (/One-Shot|^The Consultant$|^A Funny Thing|^Item 47$|^All Hail the King$/.test(t.title)) return "o";
  if (t.animated) return "a";
  if (t.special) return "sp";
  return t.kind === "f" ? "f" : "s";
}
export const CATEGORY_LABEL: Record<Category, string> = {
  f: "Movie", s: "Series", a: "Animated", sp: "Special", o: "One-Shot",
};
export const typeLabel = (t: Title) => CATEGORY_LABEL[category(t)];

export type StudioCode = "ms" | "mt" | "ma" | "nf" | "tv" | "fx" | "so" | "nl";
export function studio(t: Title): [string, StudioCode] {
  const s = t.title;
  if (t.group.ext) {
    if (/^Blade/.test(s)) return ["New Line Cinema", "nl"];
    if (/Spider-Verse/.test(s)) return ["Sony Pictures Animation", "so"];
    if (/Spider-Man|Venom|Morbius|Madame Web|Kraven/.test(s)) return ["Sony Pictures", "so"];
    return ["20th Century Fox", "fx"];
  }
  if (t.group.id === "nf") return ["Marvel Television · Netflix", "nf"];
  if (t.group.c === "tv") {
    if (/Runaways|Helstrom/.test(s)) return ["Marvel Television · Hulu", "tv"];
    if (/Cloak/.test(s)) return ["Marvel Television · Freeform", "tv"];
    return ["Marvel Television · ABC", "tv"];
  }
  if (/^Spider-Man: (Homecoming|Far From Home|No Way Home|Brand New Day)/.test(s)) return ["Marvel Studios · Sony Pictures", "ms"];
  if (s === "The Incredible Hulk") return ["Marvel Studios · Universal", "ms"];
  if (/^(Echo|Wonder Man)$/.test(s)) return ["Marvel Spotlight", "ms"];
  if (/^(Agatha All Along|VisionQuest|Ironheart|The Punisher: One Last Kill|Daredevil: Born Again)/.test(s)) return ["Marvel Television", "mt"];
  if (/X-Men ’97|Your Friendly Neighborhood|Eyes of Wakanda|Marvel Zombies|What If…\? \(Season 3\)/.test(s)) return ["Marvel Animation", "ma"];
  return ["Marvel Studios", "ms"];
}

export interface Universe { key: string; name: string; color: string }
export const UNIVERSES: Universe[] = [
  { key: "tva", name: "The TVA", color: "#1f9e89" },
  { key: "wi", name: "What If…? multiverse", color: "#7048e8" },
  { key: "an", name: "Animated universes", color: "#e8a000" },
  { key: "828", name: "Earth-828", color: "#1c7ed6" },
  { key: "fx", name: "Fox X-Men universe", color: "#f08c00" },
  { key: "fo", name: "Other Fox Marvel films", color: "#868e96" },
  { key: "sr", name: "Raimi Spider-Man", color: "#c2255c" },
  { key: "st", name: "The Amazing Spider-Man", color: "#3b5bdb" },
  { key: "ss", name: "Sony’s Spider-Man Universe", color: "#5f3dc4" },
  { key: "sv", name: "Spider-Verse", color: "#d6336c" },
  { key: "bl", name: "Blade trilogy", color: "#495057" },
];
export function universe(t: Title): Universe | null {
  const s = t.title, id = t.group.id;
  let k = "main";
  if (/^Loki/.test(s)) k = "tva";
  else if (/^What If|Marvel Zombies/.test(s)) k = "wi";
  else if (/X-Men ’97|Your Friendly Neighborhood/.test(s)) k = "an";
  else if (/Fantastic Four: First Steps/.test(s)) k = "828";
  else if (s === "Deadpool & Wolverine") k = "fx";
  else if (id === "nl") k = "bl";
  else if (id === "fox") k = /X-Men|X2|Wolverine|Logan|Deadpool|Dark Phoenix|New Mutants/.test(s) ? "fx" : "fo";
  else if (id === "sony") {
    if (/Spider-Verse/.test(s)) k = "sv";
    else if (/Amazing/.test(s)) k = "st";
    else if (/^Spider-Man( 2| 3)? ?\(?/.test(s) && !/Venom/.test(s)) k = "sr";
    else k = "ss";
  }
  return UNIVERSES.find((u) => u.key === k) ?? null;
}

/** Short names for the stats breakdown. */
export const GROUP_SHORT: Record<string, string> = {
  nf: "Netflix", tv: "Legacy TV", fox: "20th Century Fox", sony: "Sony Pictures", nl: "New Line Cinema",
};
export const isPhase = (g: Group) => /^p\d/.test(g.id);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const formatDate = (d: string) =>
  /^\d/.test(d) ? `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}` : d;
export const formatMinutes = (m: number) =>
  m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;

/** Small label shown in the cover's corner: season number or release year. */
export function coverLabel(t: Title) {
  const season = t.title.match(/\(Season (\d)\)/);
  if (season) return `Season ${season[1]}`;
  return /^\d/.test(t.date) ? t.date.slice(0, 4) : "TBA";
}
