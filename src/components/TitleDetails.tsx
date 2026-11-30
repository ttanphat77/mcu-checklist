"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EPISODES, RUNTIMES, formatDate, formatMinutes, typeLabel, type Title } from "@/lib/catalog";
import { imdbUrl, loadDetails, type Detail } from "@/lib/details";
import type { StatusCode } from "@/lib/progress";
import Cover from "./Cover";
import EpisodeChart from "./EpisodeChart";
import { adultRating } from "./PosterMarks";
import { StudioLine, WatchSplit } from "./TitleParts";

/** TMDB serves several sizes; the cards use w500, the big poster swaps in w780 after opening. */
const larger = (src: string) => src.replace(/(image\.tmdb\.org\/t\/p\/)w\d+\//, "$1w780/");
const OPEN_MS = 340;
const CLOSE_MS = 260;
const BACKDROP = "rgba(10,8,9,.88)";
const CLEAR = "rgba(10,8,9,0)";
const EASE_OUT = "cubic-bezier(.2,.85,.25,1)";
const known = (s: string | null | undefined) => (s && s !== "N/A" ? s : null);

/** "full": the poster click, with the big poster, Overview and (for series) Episodes side by side.
 *  "episodes": the Episodes button, with only the episode list. */
export type DetailsMode = "full" | "episodes";

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
    </svg>
  );
}

/** Metacritic's own colour bands. */
const metaBand = (m: string) => (+m >= 61 ? " hi" : +m < 40 ? " lo" : "");

/**
 * Details of a title. In "full" mode the poster grows out of the card's cover and shrinks back
 * into it on close; the Overview pane (IMDb rating, plot, cast, from OMDb) and, for series, the
 * Episodes pane (ticks, progress, IMDb rating per episode) sit next to it. In "episodes" mode
 * only the Episodes pane shows. Close with a click outside the panes, the × button or Escape.
 * The animation plays even with reduced motion: the owner's Windows has animations turned off,
 * and the owner asked for this effect.
 */
export default function TitleDetails({
  title,
  image,
  status,
  mode,
  watched,
  onEpisodes,
  onClose,
}: {
  title: Title;
  image?: string;
  status: StatusCode | "";
  mode: DetailsMode;
  /** Episode numbers ticked off. */
  watched: number[];
  onEpisodes: (list: number[]) => void;
  onClose: () => void;
}) {
  const eps = EPISODES[title.title];
  const solo = mode === "episodes" && Boolean(eps);
  const [url, setUrl] = useState(image);
  const [detail, setDetail] = useState<Detail | null | undefined>(undefined); // undefined while loading
  const [fetched, setFetched] = useState("");
  const [plotOpen, setPlotOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    let live = true;
    loadDetails()
      .then((d) => {
        if (!live) return;
        setDetail(d.titles[title.title] ?? null);
        setFetched(d.fetched);
      })
      .catch(() => live && setDetail(null));
    return () => {
      live = false;
    };
  }, [title.title]);

  /** Transform that lays the big poster exactly over the card's cover, or null if the cover is not on the page. */
  const overCover = useCallback(() => {
    const cover = document.querySelector<HTMLElement>(`#out .cv[data-id="${CSS.escape(title.id)}"]`);
    const big = poster.current;
    if (!cover || !big) return null;
    const a = cover.getBoundingClientRect();
    const b = big.getBoundingClientRect();
    if (!a.width || !b.width || !a.height || !b.height) return null;
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  }, [title.id]);

  const panes = () => [...(box.current?.querySelectorAll<HTMLElement>(".pzi") ?? [])];
  const closeButton = () => box.current?.querySelector<HTMLElement>(".pzx") ?? null;
  /** Stops running animations so measurements see the real layout (React runs effects twice in dev). */
  const stopAll = () =>
    [box.current, poster.current, closeButton(), ...panes()].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));

  // Runs before the first paint, so nothing is seen at its final place before it moves in.
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    stopAll();
    b.animate([{ backgroundColor: CLEAR }, { backgroundColor: BACKDROP }], { duration: OPEN_MS, easing: "ease-out" });
    const p = poster.current;
    if (p) {
      const from = overCover();
      p.animate(
        from ? [{ transform: from }, { transform: "none" }] : [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }],
        { duration: OPEN_MS, easing: EASE_OUT },
      );
      panes().forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], {
          duration: 300,
          delay: 140 + i * 70,
          easing: EASE_OUT,
          fill: "backwards",
        }),
      );
    } else {
      panes().forEach((el) =>
        el.animate([{ opacity: 0, transform: "scale(.96) translateY(8px)" }, { opacity: 1, transform: "none" }], {
          duration: 260,
          easing: EASE_OUT,
        }),
      );
    }
    closeButton()?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: p ? OPEN_MS - 100 : 120, fill: "backwards" });
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap in the sharper poster after the opening animation, once it is decoded.
  useEffect(() => {
    if (!image || solo) return;
    const big = larger(image);
    if (big === image) return;
    let live = true;
    const t = window.setTimeout(() => {
      const pre = new Image();
      pre.referrerPolicy = "no-referrer";
      pre.src = big;
      pre
        .decode()
        .then(() => live && setUrl(big))
        .catch(() => {});
    }, OPEN_MS);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [image, solo]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const b = box.current;
    if (!b) return onClose();
    stopAll();
    const opts: KeyframeAnimationOptions = { duration: CLOSE_MS, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" };
    b.animate([{ backgroundColor: BACKDROP }, { backgroundColor: CLEAR }], opts);
    closeButton()?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
    const p = poster.current;
    let last: Animation;
    if (p) {
      panes().forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" }));
      const from = overCover();
      last = p.animate(
        from ? [{ transform: "none" }, { transform: from }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }],
        opts,
      );
    } else {
      const anims = panes().map((el) =>
        el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.97) translateY(6px)" }], { ...opts, duration: 180 }),
      );
      last = anims[0] ?? b.getAnimations()[0];
    }
    last.finished.then(onClose, onClose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overCover, onClose]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".menu.open") && close();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [close]);

  // The page behind stays still while the details are open. Hiding the page scrollbar would make the
  // page wider and move the cards, so its width is added back as padding.
  useEffect(() => {
    const root = document.documentElement;
    const before = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const bar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (bar > 0) root.style.paddingRight = `${bar}px`;
    return () => {
      root.style.overflow = before.overflow;
      root.style.paddingRight = before.paddingRight;
    };
  }, []);

  const minutes = eps ? eps.reduce((a, e) => a + e[3], 0) : RUNTIMES[title.title];
  const omdbMinutes = parseInt(known(detail?.runtime) ?? "");
  const meta = [
    typeLabel(title),
    title.upcoming ? `Coming ${formatDate(title.date)}` : title.date.slice(0, 4),
    eps ? `${eps.length} episodes` : null,
    // OMDb writes "165 min"; show it like the rest of the app ("2h 45m").
    minutes ? formatMinutes(minutes) : omdbMinutes ? formatMinutes(omdbMinutes) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  /** Title block at the top of the first pane. */
  const head = (
    <>
      <p className="pzk">{meta}</p>
      <h2 id="pz-title">{title.title}</h2>
      <StudioLine title={title} />
    </>
  );
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      ref={box}
      className={`pz${solo ? " solo" : eps ? " two" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pz-title"
      onClick={close}
    >
      <div className="pzc">
        {!solo && (
          <div ref={poster} className="pzp">
            {url ? (
              // Poster links are user supplied, so a plain <img> is used (no optimisation proxy).
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setUrl(undefined)} />
            ) : (
              <Cover title={title} status={status} plain />
            )}
          </div>
        )}
        <div className="pzs2">
          {!solo && (
            <aside className="pzi" onClick={stop} aria-label="Overview">
              <div className="pzh">{head}</div>
              <div className="pzb">
                <Overview title={title} detail={detail} fetched={fetched} plotOpen={plotOpen} onTogglePlot={() => setPlotOpen((o) => !o)} />
              </div>
            </aside>
          )}
          {eps && (
            <Episodes title={title} detail={detail} watched={watched} onChange={onEpisodes} head={solo ? head : null} onClick={stop} />
          )}
        </div>
      </div>
      <button className="pzx" aria-label="Close details" autoFocus>
        ×
      </button>
    </div>
  );
}

function Overview({
  title,
  detail,
  fetched,
  plotOpen,
  onTogglePlot,
}: {
  title: Title;
  detail: Detail | null | undefined;
  fetched: string;
  plotOpen: boolean;
  onTogglePlot: () => void;
}) {
  if (detail === undefined)
    return (
      <div className="pzsk" aria-label="Loading details">
        <i />
        <i />
        <i />
      </div>
    );
  const score = detail ? (detail.season ? known(detail.seasonRating) : known(detail.rating)) : null;
  /** OMDb's full plots run long; show five lines first so the cast stays in view. */
  const plot = known(detail?.plot);
  const longPlot = (plot ?? "").length > 280;
  const rated = known(detail?.rated);
  const adult = adultRating(detail);
  const rows: [string, React.ReactNode | null][] = detail
    ? [
        // The age rating as its own row, with the same "18+" tag as the poster for R and TV-MA.
        [
          "Rated",
          rated && (
            <>
              {adult && <i className="agx">18+</i>}
              {rated}
            </>
          ),
        ],
        ["Director", known(detail.director)],
        ["Writers", known(detail.writer)],
        ["Cast", known(detail.actors)],
        ["Genre", known(detail.genre)],
        ["Awards", known(detail.awards)],
      ]
    : [];
  return (
    <>
      {score ? (
        <div className="pzr">
          <div className="pzs">
            <Star />
            <b>{score}</b>
            <span>/10</span>
          </div>
          <div className="pzrm">
            <span>{detail?.season ? `IMDb · Season ${detail.season} average` : "IMDb rating"}</span>
            {detail?.season ? <span>{detail.ratedEpisodes} rated episodes</span> : null}
          </div>
          {known(detail?.metascore) && (
            <div className={`pzmc${metaBand(detail!.metascore!)}`}>
              <b>{detail!.metascore}</b>
              <span>Metascore</span>
            </div>
          )}
        </div>
      ) : (
        <div className="pzr none">{title.upcoming ? "Not rated yet" : "No IMDb rating"}</div>
      )}
      {detail?.season && known(detail.rating) && (
        <p className="pzsub">Whole series {detail.rating}/10</p>
      )}
      {plot && (
        <div>
          <p className={`pzplot${longPlot && !plotOpen ? " clamp" : ""}`}>{plot}</p>
          {longPlot && (
            <button className="lnk" onClick={onTogglePlot}>
              {plotOpen ? "Less" : "More"}
            </button>
          )}
        </div>
      )}
      {rows.some(([, v]) => v) && (
        <dl>
          {rows.map(([k, v]) =>
            v ? (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ) : null,
          )}
        </dl>
      )}
      <div className="pza">
        <WatchSplit title={title} />
        <a className="pzimdb" href={imdbUrl(title, detail ?? undefined)} target="_blank" rel="noopener noreferrer">
          {detail ? "Open on IMDb" : "Search on IMDb"} ↗
        </a>
      </div>
      <p className="pzsrc">
        {detail === null
          ? "No OMDb entry for this title."
          : `Ratings and details from the OMDb API (CC BY-NC 4.0)${fetched ? `, as of ${formatDate(fetched)}` : ""}.`}
      </p>
    </>
  );
}

/** The Episodes pane: progress, ticks and each episode's IMDb rating. */
function Episodes({
  title,
  detail,
  watched,
  onChange,
  head,
  onClick,
}: {
  title: Title;
  detail: Detail | null | undefined;
  watched: number[];
  onChange: (list: number[]) => void;
  /** Title block, shown when this pane is on its own. */
  head: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
}) {
  const eps = EPISODES[title.title];
  const n = eps.length;
  const done = eps.filter((e) => watched.includes(e[0])).length;
  const left = eps.filter((e) => !watched.includes(e[0])).reduce((a, e) => a + e[3], 0);
  const next = eps.find((e) => !watched.includes(e[0]));
  const ratings = detail?.episodes ?? {};
  const scores = eps.map((e) => parseFloat(ratings[e[0]]?.r ?? "")).filter((x) => !Number.isNaN(x));
  const best = scores.length > 1 ? Math.max(...scores) : NaN;
  const missing = eps.filter((e) => !known(ratings[e[0]]?.r)).length;

  /** Ticking an episode ticks every episode before it; unticking clears it and every episode after it. */
  const toggle = (num: number) => {
    const at = eps.findIndex((e) => e[0] === num);
    if (watched.includes(num)) return onChange(watched.filter((z) => eps.findIndex((e) => e[0] === z) < at));
    onChange([...new Set([...watched, ...eps.slice(0, at + 1).map((e) => e[0])])]);
  };

  return (
    <aside className="pzi pze" onClick={onClick} aria-label="Episodes">
      <div className="pzh">
        {head}
        <div className="pzeh">
          <h3>Episodes</h3>
          <span>
            {done} of {n} watched{left ? ` · ${formatMinutes(left)} left` : ""}
          </span>
        </div>
        <div className="pzpr">
          <div className="bt">
            <i style={{ width: `${(done / n) * 100}%` }} />
          </div>
        </div>
        {/* The button stays in place and is disabled when there is nothing to clear, so the chart and the list
            below never move when the first episode is ticked. */}
        <div className="pzea">
          <button className="eb" disabled={!(done > 0 && done < n)} onClick={() => onChange([])}>
            Clear episodes
          </button>
        </div>
      </div>
      <div className="pzb">
        <EpisodeChart eps={eps} ratings={ratings} />
        <ol className="el pzel">
          {eps.map(([num, name, date, mins]) => {
            const on = watched.includes(num);
            const r = ratings[num];
            const score = known(r?.r);
            return (
              <li key={num}>
                <button className={`er${next && next[0] === num ? " enx" : ""}`} aria-pressed={on} onClick={() => toggle(num)}>
                  <i />
                  <b>E{num}</b>
                  <span className="en">
                    {name || `Episode ${num}`}
                    <small>
                      {formatDate(date)}
                      {mins ? ` · ${mins} min` : ""}
                    </small>
                  </span>
                </button>
                {score && r ? (
                  <a
                    className={`pzer${parseFloat(score) === best ? " top" : ""}`}
                    href={`https://www.imdb.com/title/${r.id}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`IMDb rating of E${num}: open on IMDb`}
                  >
                    <Star />
                    {score}
                  </a>
                ) : (
                  <span className="pzer none" title="No IMDb rating">
                    –
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <p className="pzsrc">
          Episode ratings from the OMDb API and from IMDb&apos;s datasets (information courtesy of IMDb, imdb.com; used with
          permission).{missing ? ` ${missing} of ${n} episodes have no rating yet.` : ""}
        </p>
      </div>
    </aside>
  );
}
