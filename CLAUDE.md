# CLAUDE.md: MCU Checklist handoff

Personal watch tracker for the Marvel Cinematic Universe, plus Marvel TV, Netflix, 20th Century Fox, Sony and New Line titles. Ported from a single-file HTML app (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\MCU-Checklist.html`) to Next.js. Read this before changing anything.

## Status

- The app runs on the owner's Windows machine with Node 20. `npm run build` passes (TypeScript strict, static export to `out/`).
- The live site is https://mcu-checklist-app.web.app on Firebase Hosting. The code is on GitHub at `ttanphat77/mcu-checklist`, branch `main`. Commits up to `e9ad9ed` (compact header) are deployed to Firebase but not pushed to GitHub. The fixed ids, the episodes label and the narrow-screen chip row came after that.
- Progress can be saved online with Google sign-in or with a username. See "Accounts and sync".
- Checked in the browser: both views, grid and list, the split watch button, the ••• menu, the details view (poster click and Episodes button, wide layout), episode ticks, usernames with and without PIN, the save prompt for guests. Firestore returns HTTP 403 to reads and writes it should refuse.
- Not checked by Claude: a full Google sign-in (the browser pane blocks the sign-in popup), and the details view at medium and phone widths.
- `AGENTS.md` is written by `next dev`. Keep it committed; removing it only makes `next dev` write it again.

## Commands

```bash
npm install
npm run dev                  # next dev -p 3001
npm run build                # static site in out/
npm start                    # npx serve out -l 3001
npm run deploy               # next build, then firebase deploy (hosting and Firestore rules)
npx firebase login           # once per machine, before the first deploy
npm run details              # rebuild src/data/details.json from OMDb (needs OMDB_API_KEY in .env.local)
npm run details -- --fresh   # same, ignoring the one-day cache in scripts/.cache
```

npm blocks the install scripts of `@firebase/util`, `protobufjs` and `re2`. They are not needed. The app builds and the CLI deploys without them.

## Stack

Next.js 16.4.6 (App Router, `output: "export"`, `images.unoptimized`, `trailingSlash`), React 19.3.1, TypeScript 5.9.2. Versions are pinned without carets on purpose: 15.5.4 had CVE-2025-66478, so do not downgrade. Path alias `@/*` maps to `./src/*`. Fonts (Anton, Be Vietnam Pro) load with a Google Fonts `<link>` in `app/layout.tsx`, not `next/font`; switching to `next/font/google` is fine on a machine with internet.

Firebase JS SDK 13.2.0 (Auth and Firestore) is a dependency. firebase-tools 15.35.0 is a dev dependency. Both are pinned.

Firebase is the only backend. Hosting serves `out/`. Auth handles Google sign-in. Firestore stores progress. There is no server code. Title details come from OMDb at build time, not at runtime.

## Layout

```
app/layout.tsx, page.tsx, globals.css   page shell and all CSS (has some dead rules)
src/components/Checklist.tsx            root client component: state, persistence, sync hook, context, outline items, dialogs, toast
src/components/useCloudSync.ts          keeps React state in step with Firestore: users/{uid} or profiles/{id}; usernames
src/components/AccountBox.tsx           header: Google button, username dropdown with search and PIN, account menu
src/components/ProfileDialog.tsx        "Save your progress": pick or create a username, Google, or keep in this browser
src/components/TitleDetails.tsx         details view: big poster, Overview pane, Episodes pane
src/components/Outline.tsx              outline of phases or eras with progress: sticky sidebar; at 860px and below a sticky chip row
src/components/StatsHeader.tsx          compact: ring, six key figures in a row, phase and studio cells that jump to their section
src/components/Toolbar.tsx              mini ring, tabs, search, grid/list toggle, filter panel
src/components/PhaseView.tsx            By Phase view (grid / list)
src/components/TimelineView.tsx         Story timeline: cards and era headings
src/components/StatusMenu.tsx           ••• menu: status, cover image (file or URL)
src/components/ScrollButtons.tsx        floating buttons: back to top, next upcoming title
src/components/TitleParts.tsx           WatchButton, MoreButton, WatchSplit ([status | •••]), EpisodesPill ("☰ 3/9 eps"), StudioLine
src/components/Dialogs.tsx              Modal wrapper only
src/components/Cover.tsx, context.tsx
src/lib/catalog.ts                      types, TITLES, BY_ID, old-id migration (currentId, migrateKeys), categories, studios, eras, formatting
src/lib/progress.ts                     storage keys, status helpers, parseData, seedCovers
src/lib/details.ts                      Detail type, lazy loader for details.json, IMDb links
src/lib/firebase.ts                     public web config, authDomain, lazy SDK loader
src/lib/scroll.ts                       stickyTop() and scrollBelowBars(): every jump scrolls below the sticky bars
src/lib/filters.ts, images.ts, icons.ts
src/data/*.json                         catalog, episodes, runtimes, posters, details (OMDb), legacy-ids (old id → new id)
scripts/fetch-details.mjs               builds details.json from OMDb; OVERRIDES fixes wrong matches
firebase.json, .firebaserc              Hosting serves out/; Firestore rules; default project mcu-checklist-app
firestore.rules                         users/{uid} owner only; names public, create once; profiles get by id, no list
```

## Data model

- Every catalog item is `[kind, title, date, id]`. The id is a fixed lowercase slug (`iron-man`, `loki-season-2`), stored in the data, and it never changes, even if the title is renamed. A new title needs a new unique id; the build stops on a missing or repeated id. Adding, moving or removing titles no longer touches anyone's saved progress.
- Until 2026-11-27 ids were positions (`p1-0` = first title of Phase 1 by date). `src/data/legacy-ids.json` maps those old ids to the new ones; it was checked against the running app (same 138 pairs). Old data is moved on load: `mcu-status` and `mcu-cov` in `loadAll`, IndexedDB images in `loadImages`, cloud documents in `parseData`; a cloud document with `v` other than 3 or with old keys is written back at once. Do not edit or delete `legacy-ids.json`; old browsers and documents may still need it.
- "What If…? An Immersive Story (special)" was removed on 2026-11-26. Its old id `p5-9` is not in the map, so progress saved for it is dropped.
- Within each group, titles are shown by release date. Dates like "Late 2026" sort last.
- Posters in `posters.json` are keyed by **title**, not id. An earlier bug keyed them by unsorted index and put 46 posters on the wrong titles; keep the title mapping.
- `details.json` is keyed by **title** too: `{ fetched, titles: { [title]: Detail } }`. Season entries carry `season`, `seasonRating` (average of the episodes) and `episodes` (`{ [n]: { r, id } }`). OMDb has ratings for 411 of 559 episodes; the rest show "–".
- Categories are Movie, Series, Animated, Special and One-Shot. Legacy Marvel TV is no longer a category; studio still tells it apart. `cleanOff` in `filters.ts` drops saved filter entries for options that no longer exist (such as `t:tv`).
- `catalog.ts` casts the JSON with `as unknown as` because tuple types don't infer from JSON.
- `TODAY` in `catalog.ts` is hard coded (`2026-11-25`) and decides what counts as upcoming. Consider `new Date()`.
- Story order comes from Aaron Perris's MCU Viewing Order sheet; the sheet's "Multiverse" era is folded into the next era.

## Storage

| Key | Contents |
| --- | --- |
| `mcu-status` | `{ [id]: { s: "p" \| "d" \| "k", n?: note, e?: episode numbers } }` (p watching, d watched, k skipped) |
| `mcu-cov` | cover URLs by id |
| `mcu-ui` | view, layout, query, off filters, filtersOpen |
| `mcu-seed` | flag: covers were seeded from posters.json |
| `mcu-sync-uid` | which account (uid) or username (`n:<id>`) this browser's data belongs to |
| `mcu-sync-dirty` | flag: local changes that Firestore has not confirmed yet |
| `mcu-profile` | `{ name, id, pin }` of the username this browser uses |
| `mcu-local-ack` | flag: the guest chose "Keep in this browser", so the save prompt stays away |
| IndexedDB `mcu-img` | images picked from disk, cropped to 400x600 WebP |
| Firestore `users/{uid}` | `{ v: 3, S, COV, off, updatedAt }` for a Google user (v 2 used the old positional ids) |
| Firestore `names/{key}` | `{ name, pin, createdAt }`; key is the lowercase name; public |
| Firestore `profiles/{id}` | same shape as `users/{uid}`; id is the lowercase name, or SHA-256 of name and PIN |

Export/import codes, Reset progress, the cover URLs dialog and bulk "Add cover images" were removed on 2026-11-27.

## Accounts and sync

- The Firebase project is `mcu-checklist-app`, owned by the owner's Google account. The Firestore `(default)` database is in `asia-southeast1`. Google is the only sign-in provider.
- `FIREBASE_CONFIG` in `src/lib/firebase.ts` is the public web config. It is not a secret. If `apiKey` is empty, the app hides sign-in and works as before.
- The SDK loads with dynamic `import()` after the page renders, so first paint does not wait for it.
- `authDomain` is always `mcu-checklist-app.firebaseapp.com`. Do not set it to the site's own host. The Google OAuth client that Firebase created only allows redirects to the firebaseapp.com handler, and any other host fails with "Error 400: redirect_uri_mismatch". This happened once on web.app. Sign-in uses `signInWithPopup`, which works with this domain in browsers that block third party storage. A custom domain must still be added to Auth "Authorized domains".
- Usernames need no sign-in. Names are 2 to 20 letters, digits, spaces, dots, dashes or underscores, and are not case sensitive. A name and its progress doc are created in one batch, so a name never exists without progress. The rules allow creating a name once and never changing or deleting it from the app; the owner deletes names in the Firebase console.
- A username's PIN is optional and 4 digits. With a PIN the progress doc id is a hash of name and PIN, and `profiles` can't be listed, so a wrong PIN finds no doc ("Wrong PIN"). This keeps out the curious, not a determined attacker: there is no server to rate limit guesses.
- When a browser attaches to an account or a username there are four cases. No cloud doc yet: this browser's data becomes the cloud copy. Browser already linked: the cloud copy wins, unless `mcu-sync-dirty` is set; then this browser wins. Google account new to this browser: both are merged, the account wins per title. Username new to this browser: the username's progress replaces this browser's, so a wrong pick never mixes two people's progress.
- If a browser remembers a username that no longer exists in `names`, it forgets it instead of recreating its doc.
- Local changes are written about 0.5 s after they happen, and right away when the tab is hidden. `onSnapshot` brings in changes from other devices. Data is compared as JSON with sorted keys, so a snapshot of our own write does not cause another write.
- Sign out, or leaving a username, clears progress in this browser and restores the seeded covers. The cloud copy keeps the data. Switching from Google to a username signs Google out first.
- A guest's first change opens "Save your progress" once, unless `mcu-local-ack` is set. The check runs in an effect after a user change, not inside the state updater.
- View, layout and search stay per browser. Images picked from disk are not synced, because Cloud Storage needs the paid Blaze plan.
- The site was on GitHub Pages for a short time. Pages is now off and its workflow is removed.

## Details view

- A poster click or a title click opens `TitleDetails` in "full" mode: the big poster, the Overview pane and, for series, the Episodes pane. At 1280px and wider these are three columns of equal height; between 861 and 1279px Overview and Episodes stack in one scrolling column; at 860px and below everything stacks. The episodes label ("☰ 3/9 eps") opens "episodes" mode: only the Episodes pane, centred, without the poster.
- The poster grows out of the card's cover (FLIP with the Web Animations API) and shrinks back on close. The big poster box is a fixed 2:3 size from CSS, so the animation never depends on image loading. Animations are cancelled before measuring, because React runs effects twice in dev.
- The zoom animates even when the system asks for reduced motion. The owner's Windows has "Show animations" turned off, and the owner asked for the effect.
- `.menu` (the ••• menu) has z-index 10, above the details overlay (9), because the panes contain a split button.
- Episode ticks: ticking an episode also ticks every episode before it; unticking one also unticks every episode after it.
- OMDb no longer returns Rotten Tomatoes scores. The OMDb key lives only in `.env.local` (git-ignored) and is never shipped.

## Behaviour rules

- The watch button toggles watched; on a series it ticks every episode. Ticking some episodes sets Watching with note "Next: Ep N". Its label shows the status ("Not watched", "Watching", "Watched", "Skipped"); a watched title shows "Unmark" on hover.
- Skipped titles don't count toward progress.
- Type and Studio filters change the stats pool; Status filter and search only hide cards.
- Upcoming titles have no status options.
- Every card uses the split button [status | •••]: grid, list and timeline. The ••• side takes the status color. The ••• menu sets Watching or Skipped and the cover image; there is no note field.
- Series show an episodes label "☰ 3/9 eps" (EpisodesPill): over the grid poster's corner, and next to the split button in list rows and timeline cards. It opens the episode list. Meta lines no longer repeat the episode count.
- The header stats are compact but complete: a 104px ring, six figures in one row (three per row up to 1100px, two per row next to the ring on phones), and every phase and studio as a small cell (name, count, thin bar), three per row (two on phones). Nothing in it is folded away; the owner asked for compact, not hidden.
- At 860px and below the outline becomes a sticky row of chips (under the toolbar, whose height Toolbar writes to `--barh`; at the top on phones, where the toolbar does not stick). The current chip is highlighted and scrolled into view. On phones the row starts with a search button that brings the toolbar back and focuses search.
- Every jump (outline, header cells, next upcoming) goes through `scrollBelowBars`, so headings land just below whatever bars are stuck to the top.
- Floating buttons: back to top (hidden near the top) and next upcoming title (each click goes to the next one below, then wraps; hidden when filters hide all upcoming titles).
- The ••• menu focuses its checked item with `preventScroll`. Without it, the page jumped to the top when the menu opened. It opens above the button when there is no room below.
- Covers use a pointer cursor, not a magnifier.

## Owner preferences (must keep)

- All UI text in English. Talk to the owner in Vietnamese, plain prose, no hyphens or em dashes in prose.
- Features the owner removed; **do not bring back**: "Up next" / "You are here" / jump to next title, tree graph timeline, character "follow" lines, TMDB "Load posters" button, poster and wiki links per card, abbreviations on covers, popup status checkboxes (replaced by the watch button), the "Where you are" note field in the ••• menu, the "How to read this" block in the timeline, the separate episode drawer.
- Netflix shows stay, as one entry per season.
- Use one service for hosting and backend (Firebase). Do not split hosting and backend across services.
- Do not scrape or embed Marvel artwork yourself. Poster URLs come from the owner's own CSV (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\marvel_posters.csv`); the footer carries the TMDB attribution.
- Do not scrape IMDb. IMDb data comes from OMDb, or from IMDb's own non-commercial datasets if the owner approves downloading them.

## Ideas not yet done

Owner has not chosen any of these: `TODAY` from the real date, fill the 148 missing episode ratings from IMDb's datasets (about 60 MB to download), search by cast and director, sorting by IMDb rating or runtime, IMDb rating on grid cards, a watch history with dates, personal ratings, changing or deleting a username's PIN in the app, Firebase App Check for the public username list, a JSON backup download for guests, PWA/offline, a custom domain, tests (Playwright smoke test of the flows above), cleaning dead CSS, a script that rebuilds `posters.json` from `marvel_posters.csv`.
