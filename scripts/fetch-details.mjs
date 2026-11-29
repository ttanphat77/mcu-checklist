// Builds src/data/details.json from the OMDb API (omdbapi.com, CC BY-NC 4.0):
// IMDb id, IMDb rating, plot, cast and more for every title in catalog.json.
// For "(Season N)" entries the season rating is the average IMDb rating of its episodes.
//
// Run: npm run details            (needs OMDB_API_KEY in .env.local)
//      npm run details -- --fresh (ignore the one-day cache, e.g. to refresh ratings)
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const KEY = process.env.OMDB_API_KEY;
if (!KEY) {
  console.error("OMDB_API_KEY is missing. Put it in .env.local.");
  process.exit(1);
}
const root = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(root, "scripts/.cache/omdb");
const OUT = path.join(root, "src/data/details.json");
const FRESH = process.argv.includes("--fresh");
const DAY = 24 * 60 * 60 * 1000;

/** Titles that OMDb finds wrongly or not at all by name. Value: the IMDb id. */
const OVERRIDES = {
  Echo: "tt13966962", // by name OMDb returns "War Tales Echo"
  "The Guardians of the Galaxy Holiday Special": "tt13623136", // a TV special, listed as a movie
};

/** Marvel One-Shots are listed on IMDb as "Marvel One-Shot: <name>". */
const ONE_SHOTS = new Set(["The Consultant", "A Funny Thing Happened on the Way to Thor's Hammer", "Item 47", "All Hail the King"]);

async function omdb(params) {
  const qs = new URLSearchParams(params).toString();
  const file = path.join(CACHE, createHash("sha1").update(qs).digest("hex") + ".json");
  if (!FRESH && existsSync(file) && Date.now() - statSync(file).mtimeMs < DAY) return JSON.parse(await readFile(file, "utf8"));
  const res = await fetch(`https://www.omdbapi.com/?${qs}&apikey=${encodeURIComponent(KEY)}`);
  if (!res.ok) throw new Error(`OMDb HTTP ${res.status}`);
  const json = await res.json();
  if (json.Response === "False" && /limit|invalid api key/i.test(json.Error ?? "")) throw new Error(`OMDb: ${json.Error}`);
  await writeFile(file, JSON.stringify(json));
  await new Promise((r) => setTimeout(r, 120));
  return json;
}

/** Turns a catalog title into what OMDb knows it as. */
function parse(title, kind) {
  let name = title.replace(/[’‘]/g, "'").replace(/…/g, "...");
  let season = null;
  let yearHint = null;
  let type = kind === "f" ? "movie" : "series";
  let m;
  if ((m = name.match(/^(.*) \(Season (\d+)\)$/))) [name, season] = [m[1], +m[2]];
  else if ((m = name.match(/^(.*) \((\d{4})\)$/))) [name, yearHint] = [m[1], m[2]];
  else if ((m = name.match(/^(.*) \(special\)$/i))) [name, type] = [m[1], "movie"];
  else if ((m = name.match(/^(.*) \(One-Shot\)$/))) [name, type] = [`Marvel One-Shot: ${m[1]}`, "movie"];
  if (ONE_SHOTS.has(name)) [name, type] = [`Marvel One-Shot: ${name}`, "movie"];
  return { name, season, yearHint, type };
}

const num = (s) => (s && s !== "N/A" ? s : null);

const catalog = JSON.parse(await readFile(path.join(root, "src/data/catalog.json"), "utf8"));
/** Titles that have an episode list in the app; their episodes get IMDb ratings too. */
const episodeLists = JSON.parse(await readFile(path.join(root, "src/data/episodes.json"), "utf8"));
const items = catalog.groups.flatMap((g) => g.i.map(([kind, title, date]) => ({ kind, title, date, ...parse(title, kind) })));
// A series' search year is the start of its first season in the catalog.
const firstYear = {};
for (const it of items)
  if (/^\d{4}/.test(it.date)) firstYear[it.name] = Math.min(firstYear[it.name] ?? 9999, +it.date.slice(0, 4));

await mkdir(CACHE, { recursive: true });
const out = {};
const report = [];
for (const it of items) {
  const year = it.yearHint ?? (firstYear[it.name] < 9999 ? String(firstYear[it.name]) : "");
  let found = OVERRIDES[it.title]
    ? await omdb({ i: OVERRIDES[it.title], plot: "full" })
    : await omdb({ t: it.name, type: it.type, plot: "full", ...(year ? { y: year } : {}) });
  // Release years differ by one now and then; retry without the year before giving up.
  if (found.Response === "False" && year && !OVERRIDES[it.title]) found = await omdb({ t: it.name, type: it.type, plot: "full" });
  if (found.Response === "False") {
    report.push(["MISSING", it.title, `${it.name} [${it.type}${year ? ` ${year}` : ""}]`, ""]);
    continue;
  }
  const rec = {
    imdb: found.imdbID,
    rating: num(found.imdbRating),
    votes: num(found.imdbVotes),
    metascore: num(found.Metascore),
    rottenTomatoes: found.Ratings?.find((r) => r.Source === "Rotten Tomatoes")?.Value ?? null,
    rated: num(found.Rated),
    runtime: num(found.Runtime),
    genre: num(found.Genre),
    director: num(found.Director),
    writer: num(found.Writer),
    actors: num(found.Actors),
    plot: num(found.Plot),
    awards: num(found.Awards),
  };
  // Series with an episode list: rate each episode. A title without "(Season N)" is season 1.
  if (episodeLists[it.title] && found.Type === "series") {
    const s = await omdb({ i: found.imdbID, Season: String(it.season ?? 1) });
    const list = s.Episodes ?? [];
    rec.episodes = Object.fromEntries(list.map((e) => [e.Episode, { r: num(e.imdbRating), id: e.imdbID }]));
    // Season lists often miss ratings (or whole episodes); asking for the single episode usually has them.
    for (const [n] of episodeLists[it.title]) {
      if (rec.episodes[n]?.r) continue;
      const e = await omdb({ i: found.imdbID, Season: String(it.season ?? 1), Episode: String(n) });
      if (e.Response === "True") rec.episodes[n] = { r: num(e.imdbRating), id: e.imdbID };
    }
    if (it.season) {
      const scores = Object.values(rec.episodes).map((e) => parseFloat(e.r)).filter((x) => !Number.isNaN(x));
      rec.season = it.season;
      rec.seasonRating = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;
      rec.ratedEpisodes = scores.length;
    }
  }
  out[it.title] = rec;
  report.push(["ok", it.title, `${found.Title} (${found.Year}) ${found.Type}`, found.imdbID]);
}

const fetched = new Date().toISOString().slice(0, 10);
await writeFile(OUT, JSON.stringify({ fetched, titles: out }, null, 1) + "\n");
for (const [s, a, b, c] of report) console.log(`${s.padEnd(7)} ${a.padEnd(52)} -> ${b.padEnd(60)} ${c}`);
console.log(`\n${Object.keys(out).length} of ${items.length} titles written to src/data/details.json`);

// OMDb has no rating for some episodes; fill them from IMDb's datasets (same --fresh flag).
await import("./fill-episode-ratings.mjs");
