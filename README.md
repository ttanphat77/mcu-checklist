# MCU Checklist

A personal watch tracker for every Marvel Cinematic Universe movie and series, plus the Marvel TV, Netflix, 20th Century Fox, Sony and New Line titles from the MCU Viewing Order sheet.

Live at **https://mcu-checklist-app.web.app**.

Built with Next.js (App Router, static export), React and TypeScript, and hosted on Firebase. Progress is saved in your browser. You can also save it online, either with a Google account or with a username that needs no sign-in. Then you can pick it up on any device.

## Features

- **By Phase** view (grid or list) and **Story timeline** view in in-universe order. A sticky outline on the left jumps to each phase or era; on narrow screens it becomes a sticky row of chips.
- Series show "☰ 3/9 eps", which opens the episode list.
- A split button per title: [status | •••]. The left part toggles Watched. The ••• menu sets Watching or Skipped, and changes the cover image.
- A details view: click a poster or a title. The poster grows out of the card. Next to it are the IMDb rating, plot, cast and crew, and for series the episode list.
- Episodes: tick them one by one, with an IMDb rating per episode. Ticking an episode also ticks the ones before it. Unticking one also unticks the ones after it. The Episodes button opens the episode list on its own.
- Save online with Google sign-in, or with a username. A username can have an optional 4-digit PIN.
- Stats header: overall ring, titles, time and episodes watched, time left, coming soon, and per-phase and per-studio bars that jump to their section.
- Filters by type, studio and status, and search.
- Cover images from URLs (seeded from `src/data/posters.json`) or from a file on your computer (stored in IndexedDB).
- Floating buttons: back to top, and go to the next upcoming title.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3001
```

Sign-in and usernames also work on `localhost`. They use the same Firebase project as the live site.

## Build

```bash
npm run build      # writes a static site to out/
npm start          # serves out/ with `serve`
```

## Deploy

The site, sign-in and database all live in one Firebase project, `mcu-checklist-app`.

```bash
npx firebase login   # once per machine
npm run deploy       # builds, then deploys hosting and Firestore rules
```

`firebase.json` serves `out/` and points to `firestore.rules`. The rules let each Google user read and write only their own document, `users/{uid}`. The username list `names` is public. A username's progress in `profiles` can be read only by its exact id, so a PIN-protected one can't be found without its PIN.

The web config in `src/lib/firebase.ts` identifies the project. It is meant to be public. If you clear `apiKey`, the app hides sign-in and keeps everything in the browser.

To use a custom domain, add it under Hosting in the Firebase console. Then add it to the Authorized domains list under Authentication, or Google sign-in will fail on it.

## Details data (IMDb ratings)

`src/data/details.json` holds the IMDb id, rating, plot, cast and per-episode ratings of every title. It comes from the OMDb API and is built once on your machine, not fetched by the app at runtime.

```bash
npm run details              # needs OMDB_API_KEY in .env.local
npm run details -- --fresh   # ignore the one-day cache, e.g. to refresh ratings
```

`.env.local` and the OMDb cache in `scripts/.cache` are git-ignored. Rerun the script, then deploy, to update ratings.

## Project layout

```
app/                    layout, page and global CSS
src/components/         UI components (Checklist is the root client component; useCloudSync handles sync)
src/lib/                catalog, progress storage, details loader, Firebase loader, filters, images, icons
src/data/               catalog.json, episodes.json, runtimes.json, posters.json, details.json
scripts/fetch-details.mjs  builds details.json from OMDb
firebase.json           Firebase Hosting and Firestore config
firestore.rules         Firestore security rules
```

## Editing the data

- **Titles and groups:** `src/data/catalog.json`. Each group holds `[kind, title, date, id]` items. The id is a fixed lowercase slug such as `iron-man`, and saved progress is keyed by it. Give a new title a new unique id, and never change an existing one, even when you rename the title. The build stops if an id is missing or used twice. `src/data/legacy-ids.json` maps the old positional ids (`p1-0` and so on) to these ids; keep it, since old browsers and cloud documents are moved over with it.
- **Episodes:** `src/data/episodes.json`, keyed by exact title, each `[number, name, airDate, minutes]`.
- **Runtimes:** `src/data/runtimes.json`, minutes by title.
- **Posters:** `src/data/posters.json`, URL by title. These seed covers on first load only.
- After changing titles or episodes, run `npm run details` so the details match.

## Storage

| Key | Contents |
| --- | --- |
| `mcu-status` | progress by title id |
| `mcu-cov` | cover URLs by title id |
| `mcu-ui` | view, layout, search, filters |
| `mcu-sync-uid`, `mcu-sync-dirty` | which account or username this browser is linked to, and unsaved changes |
| `mcu-profile` | the username this browser uses |
| `mcu-local-ack` | the guest chose to keep progress in this browser only |
| IndexedDB `mcu-img` | images picked from your computer (not synced) |
| Firestore `users/{uid}` | statuses, cover URLs and filters of a Google user |
| Firestore `names/{key}`, `profiles/{id}` | the public username list, and each username's progress |

Signing out, or switching away from a username, clears progress in that browser. It stays saved online.

## Credits

Story order follows the MCU Viewing Order sheet by Aaron Perris. Ratings and details come from the OMDb API (CC BY-NC 4.0). Poster links point to TMDB's image server: this product uses the TMDB API but is not endorsed or certified by TMDB. Marvel titles and artwork belong to their owners; this is a personal, non-commercial tracker.
