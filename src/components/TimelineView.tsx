"use client";
import { useEffect, useState } from "react";
import { EPISODES, RUNTIMES, TIMELINE, eraOf, formatDate, formatMinutes, universe, type Title } from "@/lib/catalog";
import { loadDetails, type Detail } from "@/lib/details";
import { tally, watchedEpisodes } from "@/lib/progress";
import Cover from "./Cover";
import { useChecklist } from "./context";
import { StudioLine, WatchSplit } from "./TitleParts";

const known = (s: string | null | undefined) => (s && s !== "N/A" ? s : null);

function TimelineCard({ title, detail }: { title: Title; detail?: Detail }) {
  const { progress, status, note, imageFor, openEpisodes, openDetails } = useChecklist();
  const s = status(title);
  const eps = EPISODES[title.title];
  const seen = watchedEpisodes(progress, title).length;
  const uni = universe(title);
  const runtime = eps ? eps.reduce((a, e) => a + e[3], 0) : RUNTIMES[title.title];
  const group = title.group.ext ? "" : title.group.c ? title.group.n : `${title.group.n} · ${title.group.d}`;
  const n = note(title);
  const score = detail ? (detail.season ? known(detail.seasonRating) : known(detail.rating)) : null;
  return (
    <li className={`tr s-${s || "n"}${title.upcoming ? " up" : ""}${eps ? " hasep" : ""}`} id={title.id}>
      <div className="tc">
        <div className="cvw" onClick={() => openDetails(title)}>
          <Cover title={title} status={s} note={n} image={imageFor(title)} plain />
        </div>
        <div className="ti">
          <div className="tt">
            <span className="no">#{title.order + 1}</span>
            {uni && uni.key !== "main" ? (
              <span className="ut" style={{ ["--c" as string]: uni.color }}>{uni.name}</span>
            ) : (
              <span className="ut um">Main timeline</span>
            )}
            {score && (
              <span className="lrat" title="IMDb rating">
                ★ {score}
              </span>
            )}
          </div>
          <h3 className="t">
            <button type="button" className="tb" onClick={() => openDetails(title)}>
              {title.title}
            </button>
          </h3>
          <p className="m">
            {eps ? `${eps.length} episodes · ` : ""}
            {runtime ? `${formatMinutes(runtime)} · ` : ""}
            {title.upcoming ? "Coming " : ""}
            {formatDate(title.date)}
            {group ? ` · ${group}` : ""}
          </p>
          <StudioLine title={title} />
          {eps && seen > 0 ? (
            <div className="epb">
              <div className="bt">
                <i style={{ width: `${(seen / eps.length) * 100}%` }} />
              </div>
              <span>
                {seen} of {eps.length} episodes watched{s === "p" && n ? ` · ${n}` : ""}
              </span>
            </div>
          ) : s === "p" ? (
            <div className="epb">
              <span className="wp">Watching{n ? ` · ${n}` : ""}</span>
            </div>
          ) : null}
          <div className="ac">
            <WatchSplit title={title} />
            {eps && (
              <button className="eb" data-ep={title.id} onClick={() => openEpisodes(title)}>
                Episodes
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export default function TimelineView({ titles, visible }: { titles: Title[]; visible: (t: Title) => boolean }) {
  const { progress } = useChecklist();
  const [details, setDetails] = useState<Record<string, Detail> | null>(null);

  useEffect(() => {
    loadDetails()
      .then((d) => setDetails(d.titles))
      .catch(() => {});
  }, []);

  const ordered = [...titles].sort((a, b) => a.order - b.order);
  const shown = ordered.filter(visible);
  const rows: ({ era: number } | { title: Title })[] = [];
  let prev = -1;
  for (const t of shown) {
    const e = eraOf(t);
    if (e !== prev) {
      rows.push({ era: e });
      prev = e;
    }
    rows.push({ title: t });
  }
  const eraStats = (ei: number) => {
    const list = ordered.filter((t) => eraOf(t) === ei && !t.upcoming);
    const c = tally(progress, list);
    return { d: c.d, total: list.length - c.k };
  };

  if (!shown.length) return <p className="empty">No titles match these filters.</p>;
  return (
    <>
      <div className="tbar">
        <span className="m">Order follows the MCU Viewing Order sheet by Aaron Perris; newer titles placed by best estimate.</span>
      </div>
      <ol className="tree">
        {rows.map((r) => {
          if ("title" in r) return <TimelineCard key={r.title.id} title={r.title} detail={details?.[r.title.title]} />;
          const z = eraStats(r.era);
          return (
            <li className="trh" id={`era-e${r.era}`} key={`e${r.era}`}>
              <div className="tn">
                <b>{TIMELINE[r.era][0]}</b>
                <span>{TIMELINE[r.era][1]}</span>
              </div>
              <div className="tp">
                <div className="bt">
                  <i style={{ width: `${z.total ? (z.d / z.total) * 100 : 0}%` }} />
                </div>
                <em>
                  {z.d} of {z.total} watched
                </em>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
