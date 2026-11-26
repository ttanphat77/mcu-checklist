"use client";
import { EPISODES, RUNTIMES, TIMELINE, eraOf, formatDate, formatMinutes, typeLabel, universe, type Title } from "@/lib/catalog";
import { tally, watchedEpisodes } from "@/lib/progress";
import Cover from "./Cover";
import { useChecklist } from "./context";
import { StudioLine, WatchSplit } from "./TitleParts";

function TimelineCard({ title }: { title: Title }) {
  const { progress, status, note, imageFor, openEpisodes } = useChecklist();
  const s = status(title);
  const eps = EPISODES[title.title];
  const seen = watchedEpisodes(progress, title).length;
  const uni = universe(title);
  const runtime = RUNTIMES[title.title];
  const group = title.group.ext ? "" : title.group.c ? title.group.n : `${title.group.n} · ${title.group.d}`;
  const n = note(title);
  return (
    <li className={`tr s-${s || "n"}${title.upcoming ? " up" : ""}${eps ? " hasep" : ""}`} id={title.id}>
      <div className="tc">
        <Cover title={title} status={s} note={n} image={imageFor(title)} plain />
        <div className="ti">
          <div className="tt">
            <span className="no">#{title.order + 1}</span>
            {uni && uni.key !== "main" ? (
              <span className="ut" style={{ ["--c" as string]: uni.color }}>{uni.name}</span>
            ) : (
              <span className="ut um">Main timeline</span>
            )}
          </div>
          <h3 className="t">{title.title}</h3>
          <div className="ch">
            <span>{typeLabel(title)}</span>
            {eps && <span>{eps.length} episodes</span>}
            {runtime ? <span>{formatMinutes(runtime)}</span> : null}
            <span>
              {title.upcoming ? "Coming " : "Released "}
              {formatDate(title.date)}
            </span>
          </div>
          {group && <p className="m">{group}</p>}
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
  const eras = [...new Set(rows.filter((r): r is { era: number } => "era" in r).map((r) => r.era))];
  const eraStats = (ei: number) => {
    const list = ordered.filter((t) => eraOf(t) === ei && !t.upcoming);
    const c = tally(progress, list);
    return { d: c.d, total: list.length - c.k };
  };
  const jump = (ei: number) => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`era-e${ei}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  if (!shown.length) return <p className="empty">No titles match these filters.</p>;
  return (
    <>
      <div className="howto">
        <b>How to read this</b>
        <p>
          Titles run top to bottom in story order, not release order: #1 happens first in the MCU world. The tag on each
          card shows its universe; titles from other universes, such as the Fox X-Men films or Sony’s Spider-Man films,
          sit where the MCU Viewing Order sheet places them.
        </p>
      </div>
      <div className="tbar">
        <span className="m">Order follows the MCU Viewing Order sheet by Aaron Perris; newer titles placed by best estimate.</span>
      </div>
      <nav className="tnav" aria-label="Jump to era">
        {eras.map((ei) => {
          const z = eraStats(ei);
          const pct = z.total ? (z.d / z.total) * 100 : 0;
          return (
            <button key={ei} className={`tj${z.total && z.d === z.total ? " ok" : ""}`} onClick={() => jump(ei)}>
              <b>{TIMELINE[ei][0]}</b>
              <span className="mini">
                <i style={{ width: `${pct}%` }} />
              </span>
              <em>
                {z.d}/{z.total}
              </em>
            </button>
          );
        })}
      </nav>
      <ol className="tree">
        {rows.map((r) => {
          if ("title" in r) return <TimelineCard key={r.title.id} title={r.title} />;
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
