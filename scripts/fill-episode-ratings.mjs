// Fills episode ratings that OMDb does not have, from IMDb's non-commercial datasets
// (https://developer.imdb.com/non-commercial-datasets/, personal and non-commercial use only).
// It only fills episodes without a rating in src/data/details.json; ratings from OMDb stay as they are.
// Season averages are worked out again afterwards.
//
// Run: npm run ratings            (downloads title.episode and title.ratings, about 64 MB, into scripts/.cache/imdb)
//      npm run ratings -- --fresh (download again even if the files are less than a day old)
// scripts/fetch-details.mjs runs this at the end too, because it writes details.json from scratch.
import { createReadStream, createWriteStream, existsSync, statSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

const root = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(root, "scripts/.cache/imdb");
const OUT = path.join(root, "src/data/details.json");
const FRESH = process.argv.includes("--fresh");
const DAY = 24 * 60 * 60 * 1000;
const BASE = "https://datasets.imdbws.com/";

/** Downloads a dataset file unless a copy less than a day old is already in the cache. */
async function dataset(name) {
  const file = path.join(CACHE, name);
  if (!FRESH && existsSync(file) && Date.now() - statSync(file).mtimeMs < DAY) return file;
  console.log(`Downloading ${name}…`);
  const res = await fetch(BASE + name);
  if (!res.ok || !res.body) throw new Error(`${name}: HTTP ${res.status}`);
  // Write to a temporary name first, so a broken download never looks like a finished one.
  await pipeline(Readable.fromWeb(res.body), createWriteStream(file + ".part"));
  await rename(file + ".part", file);
  return file;
}

/** Calls `row` with the columns of every line of a gzipped TSV file, header skipped. */
async function eachRow(file, row) {
  const lines = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  let first = true;
  for await (const line of lines) {
    if (first) {
      first = false;
      continue;
    }
    row(line.split("\t"));
  }
}

const data = JSON.parse(await readFile(OUT, "utf8"));
const episodeLists = JSON.parse(await readFile(path.join(root, "src/data/episodes.json"), "utf8"));

// Episodes without a rating: title, series id, season and episode number. A title without "(Season N)" is season 1.
const wanted = [];
for (const [title, eps] of Object.entries(episodeLists)) {
  const d = data.titles[title];
  if (!d?.imdb) continue;
  const season = d.season ?? 1;
  for (const [n] of eps) if (!d.episodes?.[n]?.r) wanted.push({ title, series: d.imdb, season, n });
}
console.log(`${wanted.length} episodes have no rating.`);
if (!wanted.length) process.exit(0);

await mkdir(CACHE, { recursive: true });
const episodeFile = await dataset("title.episode.tsv.gz");
const ratingFile = await dataset("title.ratings.tsv.gz");

// title.episode: tconst, parentTconst, seasonNumber, episodeNumber.
const seriesIds = new Set(wanted.map((w) => w.series));
const episodeId = new Map();
await eachRow(episodeFile, ([id, parent, season, ep]) => {
  if (seriesIds.has(parent)) episodeId.set(`${parent}|${season}|${ep}`, id);
});

// title.ratings: tconst, averageRating, numVotes.
const neededIds = new Set();
for (const w of wanted) {
  const id = data.titles[w.title].episodes?.[w.n]?.id ?? episodeId.get(`${w.series}|${w.season}|${w.n}`);
  if (id) neededIds.add((w.id = id));
}
const ratings = new Map();
await eachRow(ratingFile, ([id, rating]) => {
  if (neededIds.has(id)) ratings.set(id, rating);
});

const filled = [];
const still = [];
for (const w of wanted) {
  const d = data.titles[w.title];
  const r = w.id ? ratings.get(w.id) : undefined;
  if (!r) {
    still.push(`${w.title} ep ${w.n}${w.id ? ` (${w.id}, no rating yet)` : " (not in IMDb's episode list)"}`);
    continue;
  }
  d.episodes ??= {};
  d.episodes[w.n] = { r, id: w.id };
  filled.push(w.title);
}

// Season entries show the average of their episodes; work it out again with the new ratings.
for (const d of Object.values(data.titles)) {
  if (!d.season || !d.episodes) continue;
  const scores = Object.values(d.episodes).map((e) => parseFloat(e.r)).filter((x) => !Number.isNaN(x));
  d.seasonRating = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;
  d.ratedEpisodes = scores.length;
}

await writeFile(OUT, JSON.stringify(data, null, 1) + "\n");
console.log(`Filled ${filled.length} of ${wanted.length} episodes from IMDb's datasets.`);
if (still.length) console.log(`Still without a rating:\n  ${still.join("\n  ")}`);
