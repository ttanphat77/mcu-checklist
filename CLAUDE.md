# CLAUDE.md: MCU Checklist handoff

Personal watch tracker for the Marvel Cinematic Universe, plus Marvel TV, Netflix, 20th Century Fox, Sony and New Line titles. Ported from a single-file HTML app (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\MCU-Checklist.html`) to Next.js. Read this before changing anything.

## Status

- `npm run build` passes (TypeScript strict, static export to `out/`).
- Tested in headless Chrome on Linux: both views, watch button, ••• menu, episode drawer, filters, export then import after clearing storage, phone width (390px). No runtime errors.
- **Not yet run on the owner's Windows machine.** First task: `npm install`, then `npm run dev`, open http://localhost:3001 and fix whatever breaks. `run-dev.bat` does the same with a double-click.
- `node_modules` was deleted on purpose (a half-finished Linux install had polluted it). Install fresh on Windows.

## Commands

```bash
npm install
npm run dev     # next dev -p 3001
npm run build   # static site in out/
npm start       # npx serve out -l 3001
```

## Stack

Next.js 16.4.6 (App Router, `output: "export"`, `images.unoptimized`, `trailingSlash`), React 19.3.1, TypeScript 5.9.2. Versions are pinned without carets on purpose: 15.5.4 had CVE-2025-66478, so do not downgrade. Path alias `@/*` maps to `./src/*`. Fonts (Anton, Be Vietnam Pro) load with a Google Fonts `<link>` in `app/layout.tsx`, not `next/font`; switching to `next/font/google` is fine on a machine with internet.

No backend. Everything is in the browser.

## Layout

```
app/layout.tsx, page.tsx, globals.css   page shell; CSS ported verbatim from the HTML app (has some dead rules)
src/components/Checklist.tsx            root client component: state, persistence, context, dialogs, toast
src/components/context.tsx              ChecklistContext + useChecklist()
src/components/PhaseView.tsx            By Phase view (grid / list)
src/components/TimelineView.tsx         Story timeline: linear cards, era headings, era jump nav
src/components/StatsHeader.tsx          ring, key figures, MCU phases block, other studios block
src/components/Toolbar.tsx              tabs, search, layout toggle, filter panel, tools row
src/components/StatusMenu.tsx           ••• menu: status, note, cover image / URL
src/components/EpisodeDrawer.tsx        per episode ticks for series
src/components/Dialogs.tsx              cover URLs, export/import, reset
src/components/Cover.tsx, TitleParts.tsx
src/lib/catalog.ts                      types, TITLES, BY_ID, categories, studios, eras, formatting
src/lib/progress.ts                     storage keys, status helpers, export/import codes
src/lib/filters.ts, images.ts, icons.ts
src/data/*.json                         catalog, episodes, runtimes, posters
```

## Data model

- Title id is `groupId-index` (groups: p1 to p6, nf, tv, fox, sony, nl), assigned **after** sorting each group by date ("Late 2026" style dates sort last). Inserting a title mid group shifts later ids and breaks saved progress for them. If titles need to be added often, migrate ids to stable slugs and write a one time migration for `mcu-status`.
- Posters in `posters.json` are keyed by **title**, not id. An earlier bug keyed them by unsorted index and put 46 posters on the wrong titles; keep the title mapping.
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
| IndexedDB `mcu-img` | images picked from disk, cropped to 400x600 WebP |

Export code: base64 UTF-8 JSON `{v:2, S, COV, off}`, compatible with the HTML version. Images are not exported.

## Behaviour rules

- Watch button toggles watched; on a series it ticks every episode. Ticking some episodes sets Watching with note "Next: Ep N".
- Skipped titles don't count toward progress.
- Type and Studio filters change the stats pool; Status filter and search only hide cards.
- Upcoming titles have no status options.

## Owner preferences (must keep)

- All UI text in English. Talk to the owner in Vietnamese, plain prose, no hyphens or em dashes in prose.
- Features the owner removed; **do not bring back**: "Up next" / "You are here" / jump to next title, tree graph timeline, character "follow" lines, TMDB "Load posters" button, poster and wiki links per card, abbreviations on covers, popup status checkboxes (replaced by the watch button).
- Netflix shows stay, as one entry per season.
- Do not scrape or embed Marvel artwork yourself. Poster URLs come from the owner's own CSV (`C:\Users\matthew.phat.tran\.gemini\antigravity\scratch\marvel_posters.csv`); the footer carries the TMDB attribution.

## Ideas not yet done

Owner has not chosen any of these: stable slug ids, PWA/offline, optional sync (would need a backend), tests (Playwright smoke test of the flows above), cleaning dead CSS, a script that rebuilds `posters.json` from `marvel_posters.csv`.
