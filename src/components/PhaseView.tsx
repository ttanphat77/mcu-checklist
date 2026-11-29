"use client";
import { useEffect, useState } from "react";
import { EPISODES, GROUPS, RUNTIMES, formatDate, formatMinutes, type Title } from "@/lib/catalog";
import { loadDetails, type Detail } from "@/lib/details";
import { tally, type Layout } from "@/lib/progress";
import Cover from "./Cover";
import { AwardBadges, GoldMedalIcon, PosterMedals } from "./AwardMedals";
import { AgeBadge, PosterFrame } from "./PosterMarks";
import { useChecklist } from "./context";
import { EpisodesPill, StudioLine, WatchSplit } from "./TitleParts";

const known = (s: string | null | undefined) => (s && s !== "N/A" ? s : null);

/** Grid cards show [Mark watched | •••] under the poster; list rows show key details and actions side by side. */
function TitleCard({ title, list, detail }: { title: Title; list: boolean; detail?: Detail }) {
  const { status, note, imageFor, openDetails } = useChecklist();
  const s = status(title);
  const eps = EPISODES[title.title];
  const n = note(title);
  const runtime = eps ? eps.reduce((a, e) => a + e[3], 0) : RUNTIMES[title.title];
  const score = detail ? (detail.season ? known(detail.seasonRating) : known(detail.rating)) : null;
  const actors = known(detail?.actors);
  return (
    <article className={`card s-${s || "n"}${title.upcoming ? " up" : ""}${eps ? " hasep" : ""}`} id={title.id}>
      <div className="cvw" onClick={() => openDetails(title)}>
        <Cover title={title} status={s} note={n} image={imageFor(title)} />
        <PosterFrame title={title} detail={detail} />
        {!list && <PosterMedals detail={detail} />}
        <AgeBadge detail={detail} />
        {!list && <EpisodesPill title={title} overlay />}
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
          {list && <AwardBadges detail={detail} />}
          <p className="m">
            {!list && score && (
              <span className="grat" title="IMDb rating">
                ★ {score} ·{" "}
              </span>
            )}
            {list && runtime ? `${formatMinutes(runtime)} · ` : ""}
            {formatDate(title.date)}
          </p>
          {list && actors && <p className="lcred">{actors}</p>}
          <StudioLine title={title} />
        </div>
        {list && (
          <div className="lac">
            <EpisodesPill title={title} />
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
    if (details) return;
    loadDetails()
      .then((d) => setDetails(d.titles))
      .catch(() => {});
  }, [details]);

  const sections = GROUPS.map((g) => {
    const all = titles.filter((t) => t.group === g);
    const shown = all.filter(visible);
    if (!shown.length) return null;
    const released = all.filter((t) => !t.upcoming);
    const c = tally(progress, released);
    // Every released title that counts is watched. Skipped titles don't count, as elsewhere.
    const total = released.length - c.k;
    const complete = total > 0 && c.d === total;
    return (
      <section id={g.id} key={g.id} className={complete ? "done" : undefined}>
        <h2>
          <span className="h2t">
            <span className="h2n">{g.n}</span>
            {complete && (
              <em className="stamp" title={`All ${total} watched`}>
                <GoldMedalIcon />
                Complete
                <i className="spk s1" />
                <i className="spk s2" />
              </em>
            )}
          </span>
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
