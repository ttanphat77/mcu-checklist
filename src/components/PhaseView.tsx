"use client";
import { useEffect, useState } from "react";
import { EPISODES, GROUPS, RUNTIMES, formatDate, formatMinutes, type Title } from "@/lib/catalog";
import { loadDetails, type Detail } from "@/lib/details";
import { STATUS_LABEL, tally, watchedEpisodes, type Layout } from "@/lib/progress";
import Cover from "./Cover";
import { useChecklist } from "./context";
import { StudioLine, WatchSplit } from "./TitleParts";

const known = (s: string | null | undefined) => (s && s !== "N/A" ? s : null);

/** Grid cards show [Mark watched | •••] under the poster; list rows show key details and actions side by side. */
function TitleCard({ title, list, detail }: { title: Title; list: boolean; detail?: Detail }) {
  const { progress, status, note, imageFor, openEpisodes, openDetails } = useChecklist();
  const s = status(title);
  const eps = EPISODES[title.title];
  const seen = watchedEpisodes(progress, title).length;
  const n = note(title);
  const stateText = title.upcoming ? "Coming" : s === "p" ? `Watching${n ? `: ${n}` : ""}` : STATUS_LABEL[s];
  const runtime = eps ? eps.reduce((a, e) => a + e[3], 0) : RUNTIMES[title.title];
  const score = detail ? (detail.season ? known(detail.seasonRating) : known(detail.rating)) : null;
  const actors = known(detail?.actors);
  const episodesButton = eps && (
    <button className="eb" data-ep={title.id} onClick={() => openEpisodes(title)}>
      Episodes
    </button>
  );
  return (
    <article className={`card s-${s || "n"}${title.upcoming ? " up" : ""}${eps ? " hasep" : ""}`} id={title.id}>
      <div className="cvw" onClick={() => openDetails(title)}>
        <Cover title={title} status={s} note={n} image={imageFor(title)} />
        {!list && eps && (
          <button
            type="button"
            className="ceb"
            data-ep={title.id}
            aria-label="Episodes"
            title="Episodes"
            onClick={(e) => {
              e.stopPropagation();
              openEpisodes(title);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2.5 4h1.5M6.5 4h7M2.5 8h1.5M6.5 8h7M2.5 12h1.5M6.5 12h7" />
            </svg>
          </button>
        )}
      </div>
      {!list && <WatchSplit title={title} />}
      <div className="inf">
        <div className="lmain">
          <div className="lhead">
            <h3 className="t">
              <button type="button" className="tb" onClick={() => openDetails(title)}>
                {title.title}
              </button>
            </h3>
            {list && score && (
              <span className="lrat" title="IMDb rating">
                ★ {score}
              </span>
            )}
          </div>
          <p className="m">
            <span className="ms">{stateText} · </span>
            {eps ? `${seen ? `${seen}/` : ""}${eps.length} eps · ` : ""}
            {list && runtime ? `${formatMinutes(runtime)} · ` : ""}
            {formatDate(title.date)}
          </p>
          {list && actors && <p className="lcred">{actors}</p>}
          <StudioLine title={title} />
          {list && eps && seen > 0 && (
            <div className="epb">
              <div className="bt">
                <i style={{ width: `${(seen / eps.length) * 100}%` }} />
              </div>
              <span>
                {seen} of {eps.length} episodes watched{s === "p" && n ? ` · ${n}` : ""}
              </span>
            </div>
          )}
        </div>
        {list && (
          <div className="lac">
            {episodesButton}
            <WatchSplit title={title} />
          </div>
        )}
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
  const [details, setDetails] = useState<Record<string, Detail> | null>(null);

  useEffect(() => {
    if (layout !== "list" || details) return;
    loadDetails()
      .then((d) => setDetails(d.titles))
      .catch(() => {});
  }, [layout, details]);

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
            <TitleCard key={t.id} title={t} list={layout === "list"} detail={details?.[t.title]} />
          ))}
        </div>
      </section>
    );
  }).filter(Boolean);
  return sections.length ? <>{sections}</> : <p className="empty">No titles match these filters.</p>;
}
