"use client";
import type { StatusCode } from "@/lib/progress";
import type { Title } from "@/lib/catalog";
import type { Detail } from "@/lib/details";
import { useChecklist } from "./context";

/** A released title with an IMDb rating of at least this much is a fan favorite. */
const FAN_FAVORITE = 8;
/** Age ratings that get the "18+" tag. Only the adult ones are shown; nearly every title is PG-13 or TV-14. */
const ADULT = new Set(["R", "TV-MA"]);

/** The big Avengers movies. They get the Avengers logo on the poster's bottom-left corner. */
export const AVENGERS = new Set([
  "the-avengers",
  "avengers-age-of-ultron",
  "avengers-infinity-war",
  "avengers-endgame",
  "avengers-doomsday",
  "avengers-secret-wars",
]);
/**
 * The Avengers logo the owner chose (their own link, 2026-11-30). This is the 160px size of the same image on the same
 * server; the posters show it at about 38px. It loads from the link like the poster links do.
 */
export const AVENGERS_LOGO =
  "https://static.wikia.nocookie.net/logopedia/images/0/0a/Avengers-symbol.png/revision/latest/scale-to-width-down/160?cb=20190603192032";

/*
 * Where things sit on a poster in Grid and Timeline, so nothing covers anything else:
 *   around the poster   one frame from PosterFrame (holographic or gold)
 *   top edge            type label on the left with the "18+" tag joined to it (Cover),
 *                       award medals on the right (on the bottom edge in Timeline at 700px and below,
 *                       where posters are too narrow for both)
 *   top-left corner     IMDb rating, just below the type label (Cover); a fan favorite's rating shines gold
 *   bottom-left corner  the Avengers logo over the corner, on the six Avengers movies only (Cover); it reaches a
 *                       few px past the poster edges, never as far as the button under the poster
 *
 * Watching is never shown on the poster. The split button carries the moving dashed border in every view.
 *
 * List rows have small posters, so there the marks move into the row instead:
 *   the holographic border goes around the split button (WatchSplit ring),
 *   the fan favorite's IMDb tag shines gold (.lrat.fav), and the age rating starts the info line.
 */

/** The fan favorite label (IMDb 8.0 or more, released, not skipped), or null. A season uses its episode average. */
export function fanFavorite(title: Title, detail: Detail | null | undefined, s: StatusCode | ""): string | null {
  if (title.upcoming || s === "k" || !detail) return null;
  const score = detail.season ? detail.seasonRating : detail.rating;
  if (!(parseFloat(score ?? "") >= FAN_FAVORITE)) return null;
  return `Fan favorite · IMDb ${score}${detail.season ? " (season average)" : ""}`;
}

/** The moving yellow dashed border of a title being watched. rx is the corner radius of the dashes. */
export function DashedRing({ rx }: { rx: number }) {
  return (
    <span className="wring" aria-hidden="true">
      {/* pathLength makes the dashes the same count on every size. */}
      <svg>
        <rect width="100%" height="100%" rx={rx} pathLength="100" />
      </svg>
    </span>
  );
}

/**
 * The one frame a poster gets in Grid and Timeline, so frames never stack.
 * An upcoming title gets the holographic border. Otherwise a fan favorite gets the gold frame.
 * Watching is not a poster frame; the split button shows it (WatchSplit).
 * Every frame sits behind the poster (z-index -1 inside .cvw), so it never covers the art or the labels.
 */
export function PosterFrame({ title, detail }: { title: Title; detail?: Detail | null }) {
  const { status } = useChecklist();
  if (title.upcoming) return <span className="holo" aria-hidden="true" />;
  const s = status(title);
  const label = fanFavorite(title, detail, s);
  return label ? <span className="gfr" role="img" title={label} aria-label={label} /> : null;
}

/** "R" or "TV-MA" for the "18+" tag, or null for every other rating. */
export const adultRating = (detail?: Detail | null) =>
  detail?.rated && ADULT.has(detail.rated) ? detail.rated : null;
