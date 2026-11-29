"use client";
import { EPISODES, formatDate, studio, type Title } from "@/lib/catalog";
import { watchedEpisodes } from "@/lib/progress";
import { useChecklist } from "./context";

/**
 * "☰ 3/9 eps": how many episodes are watched; opens the episode list. The same label is used on
 * grid posters (`overlay`, drawn over the poster's corner), in list rows and on timeline cards.
 */
export function EpisodesPill({ title, overlay }: { title: Title; overlay?: boolean }) {
  const { progress, openEpisodes } = useChecklist();
  const eps = EPISODES[title.title];
  if (!eps) return null;
  const seen = watchedEpisodes(progress, title).length;
  return (
    <button
      type="button"
      className={`epl${overlay ? " ov" : ""}${seen === eps.length ? " all" : ""}`}
      data-ep={title.id}
      title="Episodes"
      aria-label={`Episodes: ${seen} of ${eps.length} watched`}
      onClick={(e) => {
        e.stopPropagation();
        openEpisodes(title);
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 4h1.5M6.5 4h7M2.5 8h1.5M6.5 8h7M2.5 12h1.5M6.5 12h7" />
      </svg>
      {/* Always "seen/total", with room for every digit of the total, so the label keeps its width when episodes are ticked. */}
      <span>
        <span className="epn" style={{ minWidth: `${String(eps.length).length}ch` }}>
          {seen}
        </span>
        /{eps.length} eps
      </span>
    </button>
  );
}

export function WatchButton({ title }: { title: Title }) {
  const { progress, status, toggleWatched } = useChecklist();
  if (title.upcoming)
    return (
      <button className="wb wu" disabled>
        Coming {formatDate(title.date)}
      </button>
    );
  const s = status(title);
  const eps = EPISODES[title.title];
  const seen = eps ? watchedEpisodes(progress, title).length : 0;
  const label =
    s === "d"
      ? "Watched"
      : s === "p"
        ? eps
          ? `Watching · ${seen}/${eps.length} eps`
          : "Watching"
        : s === "k"
          ? "Skipped"
          : "Not watched";
  return (
    <button
      className={`wb w${s || "n"}`}
      data-ck={title.id}
      aria-pressed={s === "d"}
      aria-label={`${title.title}: ${s === "d" ? "watched, click to unmark" : "mark as watched"}`}
      onClick={() => toggleWatched(title)}
    >
      {label}
    </button>
  );
}

export function MoreButton({ title }: { title: Title }) {
  const { openMenu, admin } = useChecklist();
  return (
    <button
      className="more"
      data-id={title.id}
      aria-haspopup="menu"
      aria-label={`More options for ${title.title}`}
      // An upcoming title has no status options, so the menu would be empty for everyone but the admin.
      disabled={title.upcoming && !admin}
      onClick={(e) => {
        e.stopPropagation();
        openMenu(title, e.currentTarget);
      }}
    >
      <span />
    </button>
  );
}

/** Watch button and ••• button joined as one split button: [Mark watched | •••]. */
export function WatchSplit({ title }: { title: Title }) {
  const { status } = useChecklist();
  const s = status(title);
  return (
    <div className={`split ${title.upcoming ? "wu" : `w${s || "n"}`}`}>
      <WatchButton title={title} />
      <MoreButton title={title} />
    </div>
  );
}

export function StudioLine({ title }: { title: Title }) {
  const [name, code] = studio(title);
  return <p className={`sd sd-${code}`}>{name}</p>;
}
