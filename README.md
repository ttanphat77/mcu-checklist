# MCU Checklist

A personal watch tracker for every Marvel Cinematic Universe film and series, plus the Marvel TV, Netflix, 20th Century Fox, Sony and New Line titles from the MCU Viewing Order sheet.

Built with Next.js (App Router, static export), React and TypeScript. There is no backend: progress, cover links and images live only in your browser.

## Features

- **By Phase** view (grid or list) and **Story timeline** view in in-universe order, with era jump navigation
- Watch button per title, plus a ••• menu for Watching (with a note), Skipped, and cover images
- Episode drawer for series: tick individual episodes, progress updates automatically
- Stats header: overall ring, time watched and left, per-phase and per-studio bars
- Filters by type, studio and status; search
- Cover images from URLs (seeded from `src/data/posters.json`) or from files on your computer (stored in IndexedDB)
- Export / import a progress code to move between browsers (compatible with the single-file HTML version)

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3001
```

## Build

```bash
npm run build      # writes a static site to out/
npm start          # serves out/ with `serve`
```

`out/` is plain HTML, CSS and JS, so it can be hosted anywhere static: GitHub Pages, Netlify, Vercel, Cloudflare Pages, or just opened from any web server.

## Project layout

```
app/                 layout, page and global CSS
src/components/      UI components (Checklist is the root client component)
src/lib/             catalog, progress storage, filters, images, icons
src/data/            catalog.json, episodes.json, runtimes.json, posters.json
```

## Editing the data

- **Titles and groups:** `src/data/catalog.json`. Each group holds `[kind, title, date]` items; ids are assigned after sorting by date, so stored progress is keyed by position within a group. Adding a title in the middle of a group shifts ids after it.
- **Episodes:** `src/data/episodes.json`, keyed by exact title, each `[number, name, airDate, minutes]`.
- **Runtimes:** `src/data/runtimes.json`, minutes by title.
- **Posters:** `src/data/posters.json`, URL by title. These seed covers on first load only.

## Storage keys

| Key | Contents |
| --- | --- |
| `mcu-status` | progress by title id |
| `mcu-cov` | cover URLs by title id |
| `mcu-ui` | view, layout, search, filters |
| IndexedDB `mcu-img` | images picked from your computer |

## Credits

Story order follows the MCU Viewing Order sheet by Aaron Perris. Poster links point to TMDB's image server: this product uses the TMDB API but is not endorsed or certified by TMDB. Marvel titles and artwork belong to their owners; this is a personal, non-commercial tracker.
