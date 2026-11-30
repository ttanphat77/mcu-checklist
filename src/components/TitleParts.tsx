"use client";
import { EPISODES, formatDate, studio, type Title } from "@/lib/catalog";
import { watchedEpisodes } from "@/lib/progress";
import { useChecklist } from "./context";
import { DashedRing } from "./PosterMarks";

/** "☰ 9 episodes": the number of episodes as a small link right under the title in every view; opens the episode list. */
export function EpisodesLink({ title }: { title: Title }) {
  const { openEpisodes } = useChecklist();
  const eps = EPISODES[title.title];
  if (!eps) return null;
  return (
    <button
      type="button"
      className="epm"
      title="Episodes"
      aria-label={`${eps.length} episodes, open the list`}
      onClick={(e) => {
        e.stopPropagation();
        openEpisodes(title);
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 4h1.5M6.5 4h7M2.5 8h1.5M6.5 8h7M2.5 12h1.5M6.5 12h7" />
      </svg>
      {eps.length} {eps.length === 1 ? "episode" : "episodes"}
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

/**
 * Watch button and ••• button joined as one split button: [Mark watched | •••].
 * While a title is being watched, the button carries the moving dashed border, in every view.
 * With `ring` (list rows, where posters are small), an upcoming title's button also carries the holographic border
 * the poster would get. Both borders sit outside the button, so its size and place never change.
 */
export function WatchSplit({ title, ring }: { title: Title; ring?: boolean }) {
  const { status } = useChecklist();
  const s = status(title);
  return (
    <div className={`split ${title.upcoming ? "wu" : `w${s || "n"}`} sframe`}>
      {ring && title.upcoming && <span className="holo" aria-hidden="true" />}
      {!title.upcoming && s === "p" && <DashedRing rx={13} />}
      <WatchButton title={title} />
      <MoreButton title={title} />
    </div>
  );
}

export function StudioLine({ title }: { title: Title }) {
  const [name, code] = studio(title);
  return <p className={`sd sd-${code}`}>{name}</p>;
}
