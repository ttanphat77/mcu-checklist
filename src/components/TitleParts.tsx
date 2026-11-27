"use client";
import { formatDate, studio, type Title } from "@/lib/catalog";
import { useChecklist } from "./context";

export function WatchButton({ title }: { title: Title }) {
  const { status, toggleWatched } = useChecklist();
  if (title.upcoming)
    return (
      <button className="wb wu" disabled>
        Coming {formatDate(title.date)}
      </button>
    );
  const s = status(title);
  return (
    <button
      className={`wb w${s || "n"}`}
      data-ck={title.id}
      aria-pressed={s === "d"}
      aria-label={`${title.title}: ${s === "d" ? "watched, click to unmark" : "mark as watched"}`}
      onClick={() => toggleWatched(title)}
    >
      {s === "d" ? "Watched" : s === "p" ? "Watching" : s === "k" ? "Skipped" : "Not watched"}
    </button>
  );
}

export function MoreButton({ title }: { title: Title }) {
  const { openMenu } = useChecklist();
  return (
    <button
      className="more"
      data-id={title.id}
      aria-haspopup="menu"
      aria-label={`More options for ${title.title}`}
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
