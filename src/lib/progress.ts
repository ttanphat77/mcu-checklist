import { BY_ID, EPISODES, TITLES, type Title } from "./catalog";
import posters from "@/data/posters.json";

export type StatusCode = "p" | "d" | "k";
export interface Status {
  s: StatusCode;
  /** Free-text "where you are" note for titles being watched. */
  n?: string;
  /** Episode numbers ticked off, for series. */
  e?: number[];
}
export type Progress = Record<string, Status>;
export type Covers = Record<string, string>;

export type View = "phase" | "timeline";
export type Layout = "grid" | "list";
export interface UiState {
  view: View;
  layout: Layout;
  query: string;
  /** Hidden filter options, as "group:code". */
  off: string[];
  filtersOpen: boolean;
}

export const DEFAULT_UI: UiState = { view: "phase", layout: "grid", query: "", off: [], filtersOpen: false };

export const STATUS_LABEL: Record<StatusCode | "", string> = {
  "": "Not watched", p: "Watching", d: "Watched", k: "Skipped",
};

const KEYS = { progress: "mcu-status", covers: "mcu-cov", ui: "mcu-ui", seeded: "mcu-seed" };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: progress stays in memory for this visit */
  }
}

const SEED: Covers = Object.fromEntries(
  Object.entries(posters as Record<string, string>)
    .map(([title, url]) => [TITLES.find((t) => t.title === title)?.id, url])
    .filter((e): e is [string, string] => Boolean(e[0])),
);
/** Poster URLs from posters.json, keyed by title id: the covers a new browser starts with. */
export const seedCovers = (): Covers => ({ ...SEED });

export function loadAll(): { progress: Progress; covers: Covers; ui: UiState } {
  const progress = read<Progress>(KEYS.progress, {});
  let covers = read<Covers>(KEYS.covers, {});
  if (!read(KEYS.seeded, false)) {
    covers = { ...SEED, ...covers };
    write(KEYS.covers, covers);
    write(KEYS.seeded, true);
  }
  const ui = { ...DEFAULT_UI, ...read<Partial<UiState>>(KEYS.ui, {}) };
  if (!Array.isArray(ui.off)) ui.off = [];
  return { progress: clean(progress), covers, ui };
}
export const saveProgress = (p: Progress) => write(KEYS.progress, p);
export const saveCovers = (c: Covers) => write(KEYS.covers, c);
export const saveUi = (u: UiState) => write(KEYS.ui, u);

/** Drops unknown ids and malformed entries. */
export function clean(p: Progress): Progress {
  const out: Progress = {};
  for (const [id, v] of Object.entries(p ?? {})) {
    if (BY_ID[id] && v && /^[pdk]$/.test(v.s)) out[id] = v;
  }
  return out;
}

export const statusOf = (p: Progress, t: Title): StatusCode | "" => p[t.id]?.s ?? "";
export const watchedEpisodes = (p: Progress, t: Title) => p[t.id]?.e ?? [];

/** Sets a title's status, keeping episode ticks in step. */
export function withStatus(p: Progress, id: string, s: StatusCode | ""): Progress {
  const next = { ...p };
  const eps = EPISODES[BY_ID[id].title];
  if (!s) {
    delete next[id];
    return next;
  }
  const cur: Status = { ...next[id], s };
  if (s !== "p") delete cur.n;
  if (eps && s === "d") cur.e = eps.map((e) => e[0]);
  if (s === "k") delete cur.e;
  next[id] = cur;
  return next;
}

/** Sets which episodes are ticked; status follows (none, some, all). */
export function withEpisodes(p: Progress, id: string, list: number[]): Progress {
  const eps = EPISODES[BY_ID[id].title];
  const next = { ...p };
  const arr = [...new Set(list)].sort((a, b) => a - b);
  if (!arr.length) delete next[id];
  else if (arr.length === eps.length) next[id] = { s: "d", e: arr };
  else {
    const upNext = eps.find((e) => !arr.includes(e[0]));
    next[id] = { s: "p", e: arr, n: `Next: Ep ${upNext ? upNext[0] : eps.length}` };
  }
  return next;
}

export function withNote(p: Progress, id: string, note: string): Progress {
  return { ...p, [id]: { ...p[id], s: "p", n: note } };
}

/** Minutes watched in a partly watched series. */
export function partialMinutes(p: Progress, t: Title) {
  const eps = EPISODES[t.title];
  if (!eps || statusOf(p, t) !== "p") return 0;
  const w = watchedEpisodes(p, t);
  return eps.filter((e) => w.includes(e[0])).reduce((a, e) => a + e[3], 0);
}

export function tally(p: Progress, list: Title[]) {
  const c = { d: 0, p: 0, k: 0 };
  for (const t of list) {
    const s = statusOf(p, t);
    if (s) c[s]++;
  }
  return c;
}

// Export / import as a base64 code that survives copy and paste.
export function exportCode(progress: Progress, covers: Covers, off: string[]) {
  const json = JSON.stringify({ v: 2, S: progress, COV: covers, off });
  let bin = "";
  for (const b of new TextEncoder().encode(json)) bin += String.fromCharCode(b);
  return btoa(bin);
}
export function importCode(code: string): { progress: Progress; covers?: Covers; off?: string[] } {
  const bytes = Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0));
  return parseData(JSON.parse(new TextDecoder().decode(bytes)));
}

/** Validates a `{ S, COV, off }` object, from an export code or from the account's cloud copy. */
export function parseData(o: { S?: unknown; COV?: unknown; off?: unknown } | null | undefined): {
  progress: Progress;
  covers?: Covers;
  off?: string[];
} {
  if (!o || typeof o.S !== "object") throw new Error("bad data");
  const covers: Covers = {};
  if (o.COV && typeof o.COV === "object")
    for (const [k, v] of Object.entries(o.COV)) if (BY_ID[k] && typeof v === "string" && /^https?:\/\//i.test(v)) covers[k] = v;
  return {
    progress: clean(o.S as Progress),
    covers: o.COV ? covers : undefined,
    off: Array.isArray(o.off) ? o.off.filter((z: unknown) => typeof z === "string") : undefined,
  };
}
