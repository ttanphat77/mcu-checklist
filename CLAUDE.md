# CLAUDE.md: MCU Checklist handoff

Personal watch tracker for the Marvel Cinematic Universe, plus Marvel TV, Netflix, 20th Century Fox, Sony and New Line titles. Ported from a single-file HTML app (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\MCU-Checklist.html`) to Next.js. Read this before changing anything.

## Status

- The app runs on the owner's Windows machine with Node 20. `npm run build` passes (TypeScript strict, static export to `out/`).
- The live site is https://mcu-checklist-app.web.app on Firebase Hosting. The code is on GitHub at `ttanphat77/mcu-checklist`, branch `main`. Everything up to `9a912ed` (age tag joined to the type label) is committed, pushed and deployed, as of 2026-11-30.
- Progress can be saved online with Google sign-in or with a username. See "Accounts and sync". The username Lionsibi is the admin. See "Admin".
- Checked in the browser: Grid, List and Timeline, the split watch button, the ••• menu, the details view (poster click and Episodes button, wide layout), episode ticks, usernames with and without PIN, the save prompt for guests, the admin's Manage users (a temporary username was created and deleted) and shared cover field, the poster frames, the age tag, the Complete stamp. Firestore returns HTTP 403 to reads and writes it should refuse.
- Not checked by Claude: a full Google sign-in (the browser pane blocks the sign-in popup), the details view at medium and phone widths, and deleting a username that has a PIN.
- `AGENTS.md` is written by `next dev`. Keep it committed; removing it only makes `next dev` write it again.

## Commands

```bash
npm install
npm run dev                  # next dev -p 3001
npm run build                # static site in out/
npm start                    # npx serve out -l 3001
npm run deploy               # next build, then firebase deploy (hosting and Firestore rules)
npx firebase login           # once per machine, before the first deploy
npm run details              # rebuild src/data/details.json from OMDb (needs OMDB_API_KEY in .env.local), then run ratings
npm run details -- --fresh   # same, ignoring the one-day cache in scripts/.cache
npm run ratings              # fill episode ratings that OMDb lacks from IMDb's datasets (about 64 MB, cached in scripts/.cache/imdb)
npm run ratings -- --fresh   # same, downloading the datasets again
```

npm blocks the install scripts of `@firebase/util`, `protobufjs` and `re2`. They are not needed. The app builds and the CLI deploys without them.

## Stack

Next.js 16.4.6 (App Router, `output: "export"`, `images.unoptimized`, `trailingSlash`), React 19.3.1, TypeScript 5.9.2. Versions are pinned without carets on purpose: 15.5.4 had CVE-2025-66478, so do not downgrade. Path alias `@/*` maps to `./src/*`. Fonts (Anton, Be Vietnam Pro) load with a Google Fonts `<link>` in `app/layout.tsx`, not `next/font`; switching to `next/font/google` is fine on a machine with internet. `app/favicon.ico`, `icon.svg` and `apple-icon.png` are the site icons.

Firebase JS SDK 13.2.0 (Auth and Firestore) is a dependency. firebase-tools 15.35.0 is a dev dependency. Both are pinned.

Firebase is the only backend. Hosting serves `out/`. Auth handles Google sign-in. Firestore stores progress, usernames and the shared poster links. There is no server code. Title details come from OMDb, and missing episode ratings from IMDb's datasets, at build time, not at runtime.

## Layout

```
app/layout.tsx, page.tsx, globals.css   page shell and all CSS (has some dead rules, such as .yr)
src/components/Checklist.tsx            root client component: state, persistence, sync hook, shared posters, admin flag, context, outline items, dialogs, toast
src/components/useCloudSync.ts          keeps React state in step with Firestore: users/{uid} or profiles/{id}; usernames
src/components/useSitePosters.ts        shared poster links: Firestore site/posters, cached in mcu-site-cov; setPoster for the admin
src/components/AccountBox.tsx           header: Google button, username dropdown with search and PIN, account menu (Manage users for the admin)
src/components/ProfileDialog.tsx        "Save your progress": pick or create a username, Google, or keep in this browser
src/components/AdminDialog.tsx          "Manage users" (admin only): list usernames, delete one
src/components/TitleDetails.tsx         details view: big poster, Overview pane, Episodes pane
src/components/EpisodeChart.tsx         line chart of episode ratings in the Episodes pane; best and worst episode labelled
src/components/Outline.tsx              outline of phases or eras with progress: sticky sidebar; at 860px and below a sticky chip row
src/components/StatsHeader.tsx          dashboard tiles: ring and titles, watch time, episodes, coming soon, by format, phase and studio cells that jump to their section
src/components/Toolbar.tsx              mini ring, Grid | List | Timeline switch, search, filter panel
src/components/PhaseView.tsx            By Phase view (grid / list); section titles with the Complete stamp
src/components/TimelineView.tsx         Story timeline: cards and era headings
src/components/StatusMenu.tsx           ••• menu: status; for the admin also the shared cover URL
src/components/ScrollButtons.tsx        floating buttons: back to top, next upcoming title
src/components/TitleParts.tsx           WatchButton, MoreButton, WatchSplit ([status | •••]), EpisodesPill ("☰ 3/9 eps"), StudioLine
src/components/AwardMedals.tsx          Oscar and Emmy medals on posters, award badges in list rows, GoldMedalIcon
src/components/PosterMarks.tsx          PosterFrame (one frame per poster), adultRating (R, TV-MA); the poster layout comment
src/components/Cover.tsx                poster image or coloured placeholder, type label with the "18+" tag
src/components/Dialogs.tsx              Modal wrapper only
src/components/context.tsx
src/lib/catalog.ts                      types, TITLES, BY_ID, old-id migration (currentId, migrateKeys), categories, studios, eras, formatting
src/lib/progress.ts                     storage keys, status helpers, parseData, coverFor
src/lib/details.ts                      Detail type, lazy loader for details.json, IMDb links, parseAwards
src/lib/admin.ts                        ADMIN_NAME ("lionsibi") and isAdminName
src/lib/firebase.ts                     public web config, authDomain, lazy SDK loader
src/lib/scroll.ts                       stickyTop() and scrollBelowBars(): every jump scrolls below the sticky bars
src/lib/filters.ts, images.ts, icons.ts
src/data/*.json                         catalog, episodes, runtimes, posters, details (OMDb and IMDb datasets), legacy-ids (old id → new id)
scripts/fetch-details.mjs               builds details.json from OMDb; OVERRIDES fixes wrong matches; runs fill-episode-ratings at the end
scripts/fill-episode-ratings.mjs        fills episode ratings OMDb lacks from IMDb's non-commercial datasets, then works out season averages again
firebase.json, .firebaserc              Hosting serves out/; Firestore rules; default project mcu-checklist-app
firestore.rules                         users/{uid} owner only; names public, create once, delete open; profiles get by id, no list, delete open; site/posters read by all, write open
```

## Data model

- Every catalog item is `[kind, title, date, id]`. The id is a fixed lowercase slug (`iron-man`, `loki-season-2`), stored in the data, and it never changes, even if the title is renamed. A new title needs a new unique id; the build stops on a missing or repeated id. Adding, moving or removing titles no longer touches anyone's saved progress.
- Until 2026-11-27 ids were positions (`p1-0` = first title of Phase 1 by date). `src/data/legacy-ids.json` maps those old ids to the new ones; it was checked against the running app (same 138 pairs). Old data is moved on load: `mcu-status` in `loadAll`, IndexedDB images in `loadImages`, cloud documents in `parseData`; a cloud document with `v` other than 3 or with old keys is written back at once. Do not edit or delete `legacy-ids.json`; old browsers and documents may still need it.
- "What If…? An Immersive Story (special)" was removed on 2026-11-26. Its old id `p5-9` is not in the map, so progress saved for it is dropped.
- Within each group, titles are shown by release date. Dates like "Late 2026" sort last.
- Posters in `posters.json` are keyed by **title**, not id. An earlier bug keyed them by unsorted index and put 46 posters on the wrong titles; keep the title mapping.
- A cover is chosen by `coverFor`: an image from IndexedDB first (left over from older versions), then the shared link from `site/posters`, then `posters.json`.
- `details.json` is keyed by **title** too: `{ fetched, titles: { [title]: Detail } }`. Season entries carry `season`, `seasonRating` (average of the episodes) and `episodes` (`{ [n]: { r, id } }`). Episode ratings come from OMDb, and from IMDb's datasets where OMDb has none. 561 of 563 episodes have a rating; the rest show "–". `parseAwards` reads Oscar and Emmy wins and nominations from OMDb's awards text.
- Categories are Movie, Series, Animated, Special and One-Shot. Legacy Marvel TV is no longer a category; studio still tells it apart. `cleanOff` in `filters.ts` drops saved filter entries for options that no longer exist (such as `t:tv`).
- `catalog.ts` casts the JSON with `as unknown as` because tuple types don't infer from JSON.
- `TODAY` in `catalog.ts` is hard coded (`2026-11-25`) and decides what counts as upcoming. Consider `new Date()`.
- Story order comes from Aaron Perris's MCU Viewing Order sheet; the sheet's "Multiverse" era is folded into the next era.

## Storage

| Key | Contents |
| --- | --- |
| `mcu-status` | `{ [id]: { s: "p" \| "d" \| "k", n?: note, e?: episode numbers } }` (p watching, d watched, k skipped) |
| `mcu-ui` | view, layout, query, off filters, filtersOpen |
| `mcu-site-cov` | cache of the shared poster links from `site/posters` |
| `mcu-sync-uid` | which account (uid) or username (`n:<id>`) this browser's data belongs to |
| `mcu-sync-dirty` | flag: local changes that Firestore has not confirmed yet |
| `mcu-profile` | `{ name, id, pin }` of the username this browser uses |
| `mcu-local-ack` | flag: the guest chose "Keep in this browser", so the save prompt stays away |
| `mcu-cov`, `mcu-seed` | no longer used; old browsers may still have them |
| IndexedDB `mcu-img` | images picked from disk in older versions, cropped to 400x600 WebP. Still read and shown before shared posters; nothing writes them now |
| Firestore `users/{uid}` | `{ v: 3, S, off, updatedAt }` for a Google user (v 2 used the old positional ids). Older documents may also hold `COV`; it is ignored, and writes use `mergeFields` so it stays untouched |
| Firestore `names/{key}` | `{ name, pin, createdAt }`; key is the lowercase name; public |
| Firestore `profiles/{id}` | same shape as `users/{uid}`; id is the lowercase name, or SHA-256 of `mcu-checklist|<lowercase name>|<pin>` |
| Firestore `site/posters` | `{ COV: { [id]: url }, updatedAt }`: shared cover links that replace `posters.json` for everyone |

Export/import codes, Reset progress, the cover URLs dialog and bulk "Add cover images" were removed on 2026-11-27. Choosing cover images from disk was removed later.

## Accounts and sync

- The Firebase project is `mcu-checklist-app`, owned by the owner's Google account. The Firestore `(default)` database is in `asia-southeast1`. Google is the only sign-in provider.
- `FIREBASE_CONFIG` in `src/lib/firebase.ts` is the public web config. It is not a secret. If `apiKey` is empty, the app hides sign-in and works as before.
- The SDK loads with dynamic `import()` after the page renders, so first paint does not wait for it.
- `authDomain` is always `mcu-checklist-app.firebaseapp.com`. Do not set it to the site's own host. The Google OAuth client that Firebase created only allows redirects to the firebaseapp.com handler, and any other host fails with "Error 400: redirect_uri_mismatch". This happened once on web.app. Sign-in uses `signInWithPopup`, which works with this domain in browsers that block third party storage. A custom domain must still be added to Auth "Authorized domains".
- What syncs: progress (`S`) and hidden filters (`off`) per account or username. Cover links are shared by everyone and only the admin changes them. View, layout and search stay per browser.
- Usernames need no sign-in. Names are 2 to 20 letters, digits, spaces, dots, dashes or underscores, and are not case sensitive. A name and its progress doc are created in one batch, so a name never exists without progress. A name is created once and never renamed. The admin deletes names in the app.
- A username's PIN is optional and 4 digits. With a PIN the progress doc id is a hash of name and PIN, and `profiles` can't be listed, so a wrong PIN finds no doc ("Wrong PIN"). This keeps out the curious, not a determined attacker: there is no server to rate limit guesses.
- When a browser attaches to an account or a username there are four cases. No cloud doc yet: this browser's data becomes the cloud copy. Browser already linked: the cloud copy wins, unless `mcu-sync-dirty` is set; then this browser wins. Google account new to this browser: both are merged, the account wins per title. Username new to this browser: the username's progress replaces this browser's, so a wrong pick never mixes two people's progress.
- Every time a browser attaches to a username, it checks that `names/{key}` still exists. If the name is gone, or the progress doc disappears while the page is open, the browser forgets the username, keeps its progress locally and shows a toast. It never recreates the doc.
- Local changes are written about 0.5 s after they happen, and right away when the tab is hidden. `onSnapshot` brings in changes from other devices. Data is compared as JSON with sorted keys, so a snapshot of our own write does not cause another write.
- Sign out, or leaving a username, clears progress in this browser. The cloud copy keeps the data. Switching from Google to a username signs Google out first.
- A guest's first change opens "Save your progress" once, unless `mcu-local-ack` is set. The check runs in an effect after a user change, not inside the state updater.
- The site was on GitHub Pages for a short time. Pages is now off and its workflow is removed.

## Admin

- The admin is the username Lionsibi (`ADMIN_NAME` in `src/lib/admin.ts`, compared without case). There is no other check. The owner chose this on 2026-11-29.
- Firestore rules cannot tell the admin from anyone else, because usernames have no sign-in. Deleting names and profiles and writing `site/posters` are open to anyone who calls the API. The owner accepted this.
- "Manage users" in the account menu lists every username with its PIN badge, created date, and watched count and last update (or "progress locked by PIN"). Delete asks for a confirm, then deletes `names/{key}` and, for a name without a PIN, `profiles/{key}` in one batch. A PIN profile's id is a hash, so its progress doc stays in Firestore. The admin itself has no Delete button.
- The ••• menu of the admin has "Cover image URL (for everyone)". A change is written to `site/posters` and every browser picks it up through `onSnapshot`. Clearing the field, or entering the `posters.json` link, goes back to the default poster.

## Details view

- A poster click or a title click opens `TitleDetails` in "full" mode: the big poster, the Overview pane and, for series, the Episodes pane. At 1280px and wider these are three columns of equal height; between 861 and 1279px Overview and Episodes stack in one scrolling column; at 860px and below everything stacks. The episodes label ("☰ 3/9 eps") opens "episodes" mode: only the Episodes pane, centred, without the poster.
- The poster grows out of the card's cover (FLIP with the Web Animations API) and shrinks back on close. The big poster box is a fixed 2:3 size from CSS, so the animation never depends on image loading. Animations are cancelled before measuring, because React runs effects twice in dev. Page scrolling is locked while the view is open.
- The zoom animates even when the system asks for reduced motion. The owner's Windows has "Show animations" turned off, and the owner asked for the effect.
- `.menu` (the ••• menu) has z-index 10, above the details overlay (9), because the panes contain a split button.
- The Overview pane lists Rated (OMDb's age rating, with the "18+" tag first for R and TV-MA), Director, Writers, Cast, Genre and Awards. The small line above the title no longer repeats the rating.
- The Episodes pane starts with `EpisodeChart`: each episode's IMDb rating as a line, with the best and the worst episode labelled. Hovering or touching shows one episode's rating. The episode list below carries the same numbers, so it doubles as the chart's table view. The pane credits OMDb and IMDb's datasets.
- Episode ticks: ticking an episode also ticks every episode before it; unticking one also unticks every episode after it.
- OMDb no longer returns Rotten Tomatoes scores. The OMDb key lives only in `.env.local` (git-ignored) and is never shipped.

## Behaviour rules

- The watch button toggles watched; on a series it ticks every episode. Ticking some episodes sets Watching with note "Next: Ep N". Its label shows the status ("Not watched", "Watching", "Watched", "Skipped"); hover shows "Mark watched" or "Unmark". The button keeps the same size and place in every state.
- Unmarking a watched series removes its whole entry, episode ticks included.
- Skipped titles don't count toward progress.
- Type and Studio filters change the stats pool; Status filter and search only hide cards.
- Upcoming titles have no status options, so their ••• button is disabled, except for the admin.
- Every card uses the split button [status | •••]: grid, list and timeline. The ••• side takes the status color. The ••• menu sets Watching or Skipped; there is no note field. Only the admin's menu has a cover field.
- Series show an episodes label "☰ 3/9 eps" (EpisodesPill): over the grid poster's corner, and next to the split button in list rows and timeline cards. It opens the episode list. Meta lines no longer repeat the episode count.
- Cards in every view show the IMDb rating (a season shows its episode average). Titles that won an Oscar or a Primetime Emmy show medals on the poster's top edge in grid and timeline; list rows show award and nomination badges.
- Poster layout, so nothing covers anything else (see the comment in `PosterMarks.tsx`): one frame around the poster; on the top edge the type label on the left with the age tag joined to it, and award medals on the right; the episodes label in the bottom-right corner (grid only). Frames sit behind the poster with z-index -1 inside `.cvw`, which is a stacking context.
- Each poster gets at most one frame, in this order: upcoming gets a holographic border; Watching gets a moving yellow dashed border; otherwise a released title rated 8.0 or more on IMDb (not skipped) gets a border of fire with flames above the top edge. Watching replaces fire while it lasts.
- R and TV-MA titles get a small white "18+" tag with red text joined to the end of the type label. Both ratings show the same "18+" so the tag reads the same everywhere; the tooltip names the actual rating. The tag is inside the cover, so a skipped title greys it out. On small posters (list rows, and timeline cards at 700px and below) the tag hangs under the type label.
- List rows have small posters, so their poster shows no frame and no age tag. Instead the split button carries the holographic border (upcoming) or the dashed border (Watching), the IMDb tag of a fan favorite burns with small flames, and "18+" starts the info line. A fan favorite being watched shows both, since they sit on different elements. Rows also show a Director line when OMDb names one (81 of 138 titles, mostly movies) above the cast.
- A section in By Phase whose released titles (in the current pool, skipped ones not counted) are all watched gets a "Complete" stamp with a gold medal next to its title, a gold title with a light sweeping across it, a gold count and subtitle, a gold rule, and a soft gold glow behind it. The header cells do not show this.
- A Watching card in the timeline has no border of its own; the poster's dashed frame shows the status.
- The fire, the holographic border, the dashed border, the medals and the stamp animate even when the system asks for reduced motion, like the details zoom.
- The header is a set of tiles: the ring with the title count, watch time, episodes, coming soon, a by-format strip, and every phase and studio as a small cell (name, count, thin bar). Cells sit in one row each on wide screens, three per row below 900px and two per row at 700px and below. Nothing in it is folded away; the owner asked for compact, not hidden.
- At 860px and below the outline becomes a sticky row of chips (under the toolbar, whose height Toolbar writes to `--barh`; at the top on phones, where the toolbar does not stick). The current chip is highlighted and scrolled into view. On phones the row starts with a search button that brings the toolbar back and focuses search.
- Every jump (outline, header cells, next upcoming) goes through `scrollBelowBars`, so headings land just below whatever bars are stuck to the top.
- Floating buttons: back to top (hidden near the top) and next upcoming title (each click goes to the next one below, then wraps; hidden when filters hide all upcoming titles).
- The ••• menu focuses its checked item with `preventScroll`. Without it, the page jumped to the top when the menu opened. It opens above the button when there is no room below.
- Covers use a pointer cursor, not a magnifier.

## Owner preferences (must keep)

- All UI text in English. Talk to the owner in Vietnamese, plain prose, no hyphens or em dashes in prose.
- Features the owner removed; **do not bring back**: "Up next" / "You are here" / jump to next title, tree graph timeline, character "follow" lines, TMDB "Load posters" button, poster and wiki links per card, abbreviations on covers, popup status checkboxes (replaced by the watch button), the "Where you are" note field in the ••• menu, the "How to read this" block in the timeline, the separate episode drawer, cover links saved per account, the big border around a Watching card in the timeline, the completion medal in the header cells.
- Before syncing any data, ask the owner whether it belongs to each account, to each browser, or to everyone. Do not copy an existing data shape wholesale. Cover links were once synced per account by mistake.
- Completion marks belong in the section title, not in the header.
- The age tag reads "18+" for both R and TV-MA. It sits next to the type label, stands out, and greys out with a skipped poster.
- Netflix shows stay, as one entry per season.
- Use one service for hosting and backend (Firebase). Do not split hosting and backend across services.
- Do not scrape or embed Marvel artwork yourself. Poster URLs come from the owner's own CSV (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\marvel_posters.csv`) and from the admin's shared links; the footer carries the TMDB attribution.
- Do not scrape IMDb. IMDb data comes from OMDb, or from IMDb's own non-commercial datasets (approved, used by `npm run ratings`).

## Ideas not yet done

Owner has not chosen any of these: `TODAY` from the real date, search or filter by cast and director, sorting by IMDb rating or runtime, a watch history with dates, personal ratings, changing or deleting a username's PIN in the app, deleting a PIN username's progress doc from Manage users, Firebase App Check for the public username list, a JSON backup download for guests, PWA/offline, a custom domain, tests (Playwright smoke test of the flows above), cleaning dead CSS (`.yr` and others) and the unused `coverLabel` and `putImage`, a script that rebuilds `posters.json` from `marvel_posters.csv`.

From the 2026-11-30 suggestion lists, not chosen yet: "Fans loved it" / "Critics' pick" labels from IMDb vs Metascore, a Hidden gem label, Top 10 numbers on posters, an album mode (unwatched posters in grey), time left on cards, a progress image to share, confetti when a phase is done, comparing progress between usernames (needs a privacy decision), a plot preview on hover, an Undo button in the toast (unmarking a series clears its episode ticks), marking a whole phase at once, a gold frame for Oscar and Emmy winners, a laurel frame for Metascore 75 or more, claw, mist, comic, multiverse glitch and Infinity Stones frames, and a green frame for a series with every episode ticked.

Known issue: the footer still says images added from your computer stay in this browser, but they can no longer be added.
