"use client";
import type { Title } from "@/lib/catalog";
import type { Detail } from "@/lib/details";
import { useChecklist } from "./context";

/** A released title with an IMDb rating of at least this much is a fan favorite. */
const FAN_FAVORITE = 8;
/** Age ratings that get a badge on the poster. Only the adult ones are shown; nearly every title is PG-13 or TV-14. */
const ADULT = new Set(["R", "TV-MA"]);

/*
 * Where things sit on a poster, so nothing covers anything else:
 *   around the poster   one frame from PosterFrame (holographic, dashed or fire)
 *   top edge            type label on the left, award medals on the right, flames behind both
 *   bottom-left corner  AgeBadge
 *   bottom-right corner episodes label (grid only)
 */

/**
 * The one frame a poster gets, so frames never stack.
 * An upcoming title gets the holographic border. A title being watched gets the moving dashed border.
 * Otherwise a fan favorite (IMDb 8.0 or more, not skipped) gets the border of fire.
 * Upcoming titles have no status, so the first two never meet. Watching wins over fire while it lasts.
 * Every frame sits behind the poster (z-index -1 inside .cvw), so it never covers the art or the labels.
 */
export function PosterFrame({ title, detail }: { title: Title; detail?: Detail | null }) {
  const { status } = useChecklist();
  if (title.upcoming) return <span className="holo" aria-hidden="true" />;
  const s = status(title);
  if (s === "p")
    return (
      <span className="wring" aria-hidden="true">
        {/* pathLength makes the dashes the same count on every poster size. */}
        <svg>
          <rect width="100%" height="100%" rx="12" pathLength="100" />
        </svg>
      </span>
    );
  if (s === "k" || !detail) return null;
  // A season uses the average of its episodes, the same score its card shows.
  const score = detail.season ? detail.seasonRating : detail.rating;
  if (!(parseFloat(score ?? "") >= FAN_FAVORITE)) return null;
  const label = `Fan favorite · IMDb ${score}${detail.season ? " (season average)" : ""}`;
  return <span className="fire" role="img" title={label} aria-label={label} />;
}

/** "R" or "TV-MA" in a small box on the poster's bottom-left corner. */
export function AgeBadge({ detail }: { detail?: Detail | null }) {
  const rated = detail?.rated;
  if (!rated || !ADULT.has(rated)) return null;
  return (
    <span className="agb" title={`Rated ${rated}`} aria-label={`Rated ${rated}`}>
      {rated}
    </span>
  );
}
