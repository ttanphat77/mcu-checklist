"use client";
import { EPISODES, GROUPS, GROUP_SHORT, RUNTIMES, formatDate, formatMinutes, isPhase, type Group, type Title } from "@/lib/catalog";
import { partialMinutes, statusOf, tally, watchedEpisodes, type Progress } from "@/lib/progress";

const R = 44;
const C = 2 * Math.PI * R;

function GroupRow({ group, released, progress }: { group: Group; released: Title[]; progress: Progress }) {
  const list = released.filter((t) => t.group === group);
  const c = tally(progress, list);
  const total = list.length - c.k;
  if (!total) return null;
  const d = (c.d / total) * 100, p = (c.p / total) * 100;
  const done = c.d === total;
  const jump = () => {
    const el = document.getElementById(group.id) ?? (list[0] && document.getElementById(list[0].id));
    if (!el) return;
    const bar = document.querySelector<HTMLElement>(".bar")?.offsetHeight ?? 58;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - bar - 16), behavior: "smooth" });
  };
  return (
    <button
      type="button"
      className={`br${done ? " done" : ""}`}
      title={`${group.n}: ${c.d} of ${total} watched (${Math.round(d)}%) · Click to jump`}
      onClick={jump}
    >
      <span>{GROUP_SHORT[group.id] ?? group.n}</span>
      <div className="bt">
        <i style={{ width: `${d}%` }} />
        <u style={{ left: `${d}%`, width: `${p}%` }} />
      </div>
      <em>
        {c.d}/{total}
      </em>
    </button>
  );
}

function Block({ heading, groups, released, progress }: { heading: string; groups: Group[]; released: Title[]; progress: Progress }) {
  const list = released.filter((t) => groups.includes(t.group));
  if (!list.length) return null;
  const c = tally(progress, list);
  const total = list.length - c.k;
  const pct = total ? Math.round((c.d / total) * 100) : 0;
  return (
    <div className="bg">
      <h3>
        {heading}
        <span>
          {c.d}/{total} · {pct}%
        </span>
      </h3>
      {groups.map((g) => (
        <GroupRow key={g.id} group={g} released={released} progress={progress} />
      ))}
    </div>
  );
}

export default function StatsHeader({
  pool,
  progress,
  account,
  breakdownOpen,
  onToggleBreakdown,
}: {
  pool: Title[];
  progress: Progress;
  /** Sign-in box shown at the top right. */
  account?: React.ReactNode;
  /** The per-phase and per-studio bars are shown; collapsed they become one summary line. */
  breakdownOpen: boolean;
  onToggleBreakdown: () => void;
}) {
  const released = pool.filter((t) => !t.upcoming);
  const c = tally(progress, released);
  const total = released.length - c.k;
  const pct = total ? Math.round((c.d / total) * 100) : 0;
  const fd = total ? c.d / total : 0, fp = total ? c.p / total : 0;
  const live = released.filter((t) => statusOf(progress, t) !== "k");
  const movies = live.filter((t) => t.kind === "f");
  const series = live.filter((t) => t.kind === "s");
  const moviesDone = movies.filter((t) => statusOf(progress, t) === "d").length;
  const seriesDone = series.filter((t) => statusOf(progress, t) === "d").length;

  let epsDone = 0;
  let epsTotal = 0;
  for (const t of live) {
    const eps = EPISODES[t.title];
    if (!eps) continue;
    epsTotal += eps.length;
    epsDone += statusOf(progress, t) === "d" ? eps.length : watchedEpisodes(progress, t).length;
  }

  const watchedMin = live.reduce((a, t) => a + (statusOf(progress, t) === "d" ? RUNTIMES[t.title] ?? 0 : partialMinutes(progress, t)), 0);
  const left = live.filter((t) => statusOf(progress, t) !== "d");
  const leftMin = left.reduce((a, t) => a + Math.max(0, (RUNTIMES[t.title] ?? 0) - partialMinutes(progress, t)), 0);
  const totalMin = watchedMin + leftMin;
  const timePct = totalMin ? Math.round((watchedMin / totalMin) * 100) : 0;

  const upcoming = pool.filter((t) => t.upcoming);
  const nextUp = [...upcoming].sort((a, b) => (a.date < b.date ? -1 : 1))[0];

  /** "12/72" for the titles of these groups, skipped ones left out, as in the expanded blocks. */
  const share = (inGroup: (g: Group) => boolean) => {
    const list = released.filter((t) => inGroup(t.group));
    const z = tally(progress, list);
    return list.length ? `${z.d}/${list.length - z.k}` : "";
  };
  const phases = share(isPhase);
  const others = share((g) => !isPhase(g));

  return (
    <header className="pad">
      <div className="wrap">
        <div className="htop">
          <div>
            <h1>
              Checklist <em>MCU</em>
            </h1>
            <p className="sub">
              Every Marvel Cinematic Universe movie and series, plus the Marvel TV, Netflix, Fox, Sony and New Line titles
              from the viewing order sheet. Updated Nov 25, 2026.
            </p>
          </div>
          {account}
        </div>
        <div className="stp">
          <div className="ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="9" />
              <circle cx="50" cy="50" r={R} fill="none" stroke="var(--yel)" strokeWidth="9" strokeDasharray={`${C * (fd + fp)} ${C}`} />
              <circle cx="50" cy="50" r={R} fill="none" stroke="#fff" strokeWidth="9" strokeDasharray={`${C * fd} ${C}`} />
            </svg>
            <div className="rv">
              <b>{pct}%</b>
              <span>complete</span>
            </div>
          </div>
          <dl className="kf">
            <div className="hk">
              <dt>Titles watched</dt>
              <dd>
                {c.d}
                <small>of {total}</small>
                <small className="u">
                  {moviesDone}/{movies.length} movies · {seriesDone}/{series.length} series
                </small>
              </dd>
            </div>
            <div>
              <dt>Time watched</dt>
              <dd>
                {formatMinutes(watchedMin)}
                <small className="u">{timePct}% of total runtime</small>
              </dd>
            </div>
            <div>
              <dt>Episodes watched</dt>
              <dd>
                {epsDone}
                <small>of {epsTotal}</small>
                <small className="u">
                  {c.p} watching · {c.k} skipped
                </small>
              </dd>
            </div>
            <div>
              <dt>Time left</dt>
              <dd>
                {formatMinutes(leftMin)}
                <small className="u">
                  {leftMin > 0 ? `~${Math.ceil(leftMin / 120)} days at 2h/day` : "All caught up!"}
                </small>
              </dd>
            </div>
            <div>
              <dt>Titles left</dt>
              <dd>
                {total - c.d}
                <small className="u">
                  {movies.length - moviesDone} movies · {series.length - seriesDone} series
                </small>
              </dd>
            </div>
            <div>
              <dt>Coming soon</dt>
              <dd>
                {upcoming.length}
                {nextUp && (
                  <small className="u" title={`${nextUp.title} (${formatDate(nextUp.date)})`}>
                    Next: {formatDate(nextUp.date)}
                  </small>
                )}
              </dd>
            </div>
          </dl>
        </div>
        <div className={`brk${breakdownOpen ? " open" : ""}`}>
          <button type="button" className="brt" aria-expanded={breakdownOpen} aria-controls="brk" onClick={onToggleBreakdown}>
            <b>Breakdown</b>
            <em>
              {[phases && `MCU phases ${phases}`, others && `Other studios & TV ${others}`].filter(Boolean).join(" · ")}
            </em>
            <i className="achv" aria-hidden="true" />
          </button>
          {breakdownOpen && (
            <>
              <div id="brk">
                <Block heading="MCU phases" groups={GROUPS.filter(isPhase)} released={released} progress={progress} />
                <Block heading="Other studios & TV" groups={GROUPS.filter((g) => !isPhase(g))} released={released} progress={progress} />
              </div>
              <div className="kk">
                <i className="w" />
                Watched <i className="p" />
                Watching <span className="kjump">· Click any row to jump</span>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
