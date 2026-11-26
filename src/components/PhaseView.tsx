"use client";
import { EPISODES, GROUPS, formatDate, typeLabel, type Title } from "@/lib/catalog";
import { STATUS_LABEL, tally, watchedEpisodes, type Layout } from "@/lib/progress";
import Cover from "./Cover";
import { useChecklist } from "./context";
import { MoreButton, StudioLine, WatchButton, WatchSplit } from "./TitleParts";

/** Grid cards show [Mark watched | •••] under the poster; list rows keep ••• top right and the button under the text. */
function TitleCard({ title, list }: { title: Title; list: boolean }) {
  const { progress, status, note, imageFor, openEpisodes } = useChecklist();
  const s = status(title);
  const eps = EPISODES[title.title];
  const seen = watchedEpisodes(progress, title).length;
  const stateText = title.upcoming ? "Coming" : s === "p" ? `Watching${note(title) ? `: ${note(title)}` : ""}` : STATUS_LABEL[s];
  return (
    <article className={`card s-${s || "n"}${title.upcoming ? " up" : ""}${eps ? " hasep" : ""}`} id={title.id}>
      <div onClick={() => eps && openEpisodes(title)}>
        <Cover title={title} status={s} note={note(title)} image={imageFor(title)} />
      </div>
      {!list && <WatchSplit title={title} />}
      <div className="inf">
        <div>
          <h3 className="t">
            {eps ? (
              <button className="tb" data-ep={title.id} onClick={() => openEpisodes(title)}>
                {title.title}
              </button>
            ) : (
              title.title
            )}
          </h3>
          <p className="m">
            <span className="ms">{stateText} · </span>
            {title.animated ? <span className="tagA">Animated</span> : typeLabel(title)}
            {eps ? ` · ${seen ? `${seen}/` : ""}${eps.length} eps` : ""} · {formatDate(title.date)}
          </p>
          <StudioLine title={title} />
        </div>
        {list && <MoreButton title={title} />}
        {list && <WatchButton title={title} />}
      </div>
    </article>
  );
}

export default function PhaseView({
  titles,
  visible,
  layout,
}: {
  titles: Title[];
  visible: (t: Title) => boolean;
  layout: Layout;
}) {
  const { progress } = useChecklist();
  const sections = GROUPS.map((g) => {
    const all = titles.filter((t) => t.group === g);
    const shown = all.filter(visible);
    if (!shown.length) return null;
    const released = all.filter((t) => !t.upcoming);
    const c = tally(progress, released);
    return (
      <section id={g.id} key={g.id}>
        <h2>
          {g.n}
          <span>
            {c.d}/{released.length - c.k} watched
          </span>
        </h2>
        <p className="pd">{g.d}</p>
        <div className="grid">
          {shown.map((t) => (
            <TitleCard key={t.id} title={t} list={layout === "list"} />
          ))}
        </div>
      </section>
    );
  }).filter(Boolean);
  return sections.length ? <>{sections}</> : <p className="empty">No titles match these filters.</p>;
}
