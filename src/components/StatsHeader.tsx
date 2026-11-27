"use client";
import {
  CATEGORY_LABEL,
  EPISODES,
  GROUPS,
  GROUP_SHORT,
  RUNTIMES,
  category,
  formatDate,
  formatMinutes,
  isPhase,
  type Group,
  type Title,
} from "@/lib/catalog";
import { partialMinutes, statusOf, tally, watchedEpisodes, type Progress } from "@/lib/progress";
import { scrollBelowBars } from "@/lib/scroll";

const R = 42;
const C = 2 * Math.PI * R;

/** Short names for the small studio cells, the same as the outline uses. The full name is in the tooltip. */
const CELL_NAME: Record<string, string> = { nf: "Netflix", tv: "Legacy TV", fox: "Fox", sony: "Sony", nl: "New Line" };

const jumpTo = (el: HTMLElement | null | undefined) => {
  if (el) scrollBelowBars(el);
};

interface GroupStat {
  group: Group;
  list: Title[];
  done: number;
  watching: number;
  total: number;
}

function GroupCell({ group, list, done, watching, total }: GroupStat) {
  const d = (done / total) * 100;
  const p = (watching / total) * 100;
  const full = isPhase(group) ? `${group.n} · ${group.d}` : GROUP_SHORT[group.id] ?? group.n;
  return (
    <button
      type="button"
      className={`gc${done === total ? " done" : ""}`}
      title={`${full}: ${done} of ${total} watched (${Math.round(d)}%) · Click to jump`}
      onClick={() => jumpTo(document.getElementById(group.id) ?? (list[0] && document.getElementById(list[0].id)))}
    >
      <span className="gn">{CELL_NAME[group.id] ?? group.n}</span>
      <em>
        {done}/{total}
      </em>
      <span className="bt">
        <i style={{ width: `${d}%` }} />
        <u style={{ left: `${d}%`, width: `${p}%` }} />
      </span>
    </button>
  );
}

/** A card of phase or studio cells. Titles marked skipped don't count. */
function GroupCard({
  heading,
  groups,
  released,
  progress,
}: {
  heading: React.ReactNode;
  groups: Group[];
  released: Title[];
  progress: Progress;
}) {
  const stats: GroupStat[] = groups
    .map((group) => {
      const list = released.filter((t) => t.group === group);
      const c = tally(progress, list);
      return { group, list, done: c.d, watching: c.p, total: list.length - c.k };
    })
    .filter((s) => s.total > 0);
  if (!stats.length) return null;
  const done = stats.reduce((a, s) => a + s.done, 0);
  const total = stats.reduce((a, s) => a + s.total, 0);
  return (
    <div className="tile gcard" style={{ ["--n" as string]: stats.length }}>
      <h3 className="th">
        <span className="gch">{heading}</span>
        <span className="gct">
          {done}/{total} · {Math.round((done / total) * 100)}%
        </span>
      </h3>
      <div className="gcells">
        {stats.map((s) => (
          <GroupCell key={s.group.id} {...s} />
        ))}
      </div>
    </div>
  );
}

export default function StatsHeader({
  pool,
  progress,
  account,
}: {
  pool: Title[];
  progress: Progress;
  /** Sign-in box shown at the top right. */
  account?: React.ReactNode;
}) {
  const released = pool.filter((t) => !t.upcoming);
  const c = tally(progress, released);
  const total = released.length - c.k;
  const pct = total ? Math.round((c.d / total) * 100) : 0;
  const fd = total ? c.d / total : 0;
  const fp = total ? c.p / total : 0;
  const live = released.filter((t) => statusOf(progress, t) !== "k");

  const byCat = (["f", "s", "a", "sp", "o"] as const)
    .map((code) => {
      const items = live.filter((t) => category(t) === code);
      const done = items.filter((t) => statusOf(progress, t) === "d").length;
      return { code, label: CATEGORY_LABEL[code], done, total: items.length };
    })
    .filter((x) => x.total > 0);

  let epsDone = 0;
  let epsTotal = 0;
  for (const t of live) {
    const eps = EPISODES[t.title];
    if (!eps) continue;
    epsTotal += eps.length;
    epsDone += statusOf(progress, t) === "d" ? eps.length : watchedEpisodes(progress, t).length;
  }
  const epsPct = epsTotal ? Math.round((epsDone / epsTotal) * 100) : 0;

  const watchedMin = live.reduce(
    (a, t) => a + (statusOf(progress, t) === "d" ? RUNTIMES[t.title] ?? 0 : partialMinutes(progress, t)),
    0,
  );
  const left = live.filter((t) => statusOf(progress, t) !== "d");
  const leftMin = left.reduce((a, t) => a + Math.max(0, (RUNTIMES[t.title] ?? 0) - partialMinutes(progress, t)), 0);
  const totalMin = watchedMin + leftMin;
  const timePct = totalMin ? Math.round((watchedMin / totalMin) * 100) : 0;

  const upcoming = [...pool.filter((t) => t.upcoming)].sort((a, b) => (a.date < b.date ? -1 : 1));
  const nextUp = upcoming[0];

  return (
    <header className="pad">
      <div className="wrap">
        <div className="htop">
          <div className="brand">
            <h1>
              Checklist <em>MCU</em>
            </h1>
            <p className="sub">
              Every Marvel Cinematic Universe movie and series, plus Marvel TV, Netflix, Fox, Sony &amp; New Line.
            </p>
          </div>
          {account}
        </div>

        {/* Wide screens: two rows of tiles (figures on top; formats, phases and studios below).
            Narrow screens: the overall tile opens up (display: contents), so the ring sits next to a 2x2 grid of figures. */}
        <div className="dash">
          <div className="tile hero">
            <div className="ring">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke="var(--yel)"
                  strokeWidth="10"
                  strokeDasharray={`${C * (fd + fp)} ${C}`}
                />
                <circle cx="50" cy="50" r={R} fill="none" stroke="var(--red)" strokeWidth="10" strokeDasharray={`${C * fd} ${C}`} />
              </svg>
              <div className="rv">
                <b>{pct}%</b>
                <span>done</span>
              </div>
            </div>

            <div className="kpi hsum">
              <p className="tl">
                Titles <em>{pct}%</em>
              </p>
              <p className="kv">
                {c.d}
                <small>/{total}</small>
              </p>
              <div className="kbar">
                <i style={{ width: `${fd * 100}%` }} />
                <u style={{ left: `${fd * 100}%`, width: `${fp * 100}%` }} />
              </div>
              <p className="ks">
                {total - c.d - c.p} left{c.p ? ` · ${c.p} watching` : ""}
                {c.k ? ` · ${c.k} skipped` : ""}
              </p>
            </div>
          </div>

          <div className="tile kpi kt">
            <p className="tl">
              Watch time <em>{timePct}%</em>
            </p>
            <p className="kv">
              {formatMinutes(watchedMin)}
              <small>/{formatMinutes(totalMin)}</small>
            </p>
            <div className="kbar">
              <i style={{ width: `${timePct}%` }} />
            </div>
            <p className="ks">
              {leftMin > 0 ? `${formatMinutes(leftMin)} left (~${Math.ceil(leftMin / 120)}d at 2h/d)` : "All caught up!"}
            </p>
          </div>

          <div className="tile kpi ke">
            <p className="tl">
              Episodes <em>{epsPct}%</em>
            </p>
            <p className="kv">
              {epsDone}
              <small>/{epsTotal}</small>
            </p>
            <div className="kbar ep">
              <i style={{ width: `${epsPct}%` }} />
            </div>
            <p className="ks">{epsTotal - epsDone} episodes remaining</p>
          </div>

          <div className="tile kpi kn">
            <p className="tl">
              Coming soon <em>{upcoming.length}</em>
            </p>
            {nextUp ? (
              <>
                <button
                  type="button"
                  className="kv kup"
                  onClick={() => jumpTo(document.getElementById(nextUp.id))}
                  title={`Jump to ${nextUp.title}`}
                >
                  {nextUp.title}
                </button>
                <p className="ks">
                  <b>{formatDate(nextUp.date)}</b> · {nextUp.group.n}
                </p>
              </>
            ) : (
              <p className="kv">0</p>
            )}
          </div>

          {byCat.length > 0 && (
            <div className="tile fmtc">
              <h3 className="th">
                <span className="gch">By format</span>
              </h3>
              <ul className="fmt" aria-label="Progress by format">
                {byCat.map((cat) => (
                  <li key={cat.code}>
                    <u className={`tdot ct-${cat.code}`} />
                    {cat.label}
                    <b>
                      {cat.done}/{cat.total}
                    </b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="groups">
            <GroupCard heading="MCU Phases" groups={GROUPS.filter(isPhase)} released={released} progress={progress} />
            <GroupCard
              heading={
                <>
                  <span className="hw">Other </span>Studios &amp; TV
                </>
              }
              groups={GROUPS.filter((g) => !isPhase(g))}
              released={released}
              progress={progress}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
