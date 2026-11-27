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

function GroupRow({ group, released, progress }: { group: Group; released: Title[]; progress: Progress }) {
  const list = released.filter((t) => t.group === group);
  const c = tally(progress, list);
  const total = list.length - c.k;
  if (!total) return null;
  const d = (c.d / total) * 100;
  const p = (c.p / total) * 100;
  const done = c.d === total;
  const jump = () => {
    const el = document.getElementById(group.id) ?? (list[0] && document.getElementById(list[0].id));
    if (el) scrollBelowBars(el);
  };
  return (
    <button
      type="button"
      className={`br${done ? " done" : ""}`}
      title={`${group.n}: ${c.d} of ${total} watched (${Math.round(d)}%) · Click to jump`}
      onClick={jump}
    >
      <span>{GROUP_SHORT[group.id] ?? group.n}</span>
      <em>
        {c.d}/{total}
      </em>
      <div className="bt">
        <i style={{ width: `${d}%` }} />
        <u style={{ left: `${d}%`, width: `${p}%` }} />
      </div>
    </button>
  );
}

function GroupBlock({
  heading,
  groups,
  released,
  progress,
}: {
  heading: string;
  groups: Group[];
  released: Title[];
  progress: Progress;
}) {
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

  const jumpTo = (id?: string) => {
    if (!id) return;
    const el = document.getElementById(id);
    if (el) scrollBelowBars(el);
  };

  return (
    <header className="pad">
      <div className="wrap">
        <div className="htop">
          <div>
            <h1>
              Checklist <em>MCU</em>
            </h1>
            <p className="sub">
              Every Marvel Cinematic Universe movie and series, plus Marvel TV, Netflix, Fox, Sony &amp; New Line.
            </p>
          </div>
          {account}
        </div>

        {/* Main dashboard split: Left = Overall stats & format strip, Right = MCU Phases & Other Studios */}
        <div className="sgrid">
          <div className="sleft">
            <div className="stp">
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
                  <circle
                    cx="50"
                    cy="50"
                    r={R}
                    fill="none"
                    stroke="var(--red)"
                    strokeWidth="10"
                    strokeDasharray={`${C * fd} ${C}`}
                  />
                </svg>
                <div className="rv">
                  <b>{pct}%</b>
                  <span>done</span>
                </div>
              </div>

              <dl className="kf">
                <div className="hk">
                  <dt>
                    Titles <em>{pct}%</em>
                  </dt>
                  <dd>
                    {c.d}
                    <small>/{total}</small>
                  </dd>
                  <div className="kbar">
                    <i style={{ width: `${fd * 100}%` }} />
                    <u style={{ left: `${fd * 100}%`, width: `${fp * 100}%` }} />
                  </div>
                  <p className="ks">
                    {total - c.d - c.p} left{c.p ? ` · ${c.p} watching` : ""}
                    {c.k ? ` · ${c.k} skipped` : ""}
                  </p>
                </div>

                <div>
                  <dt>
                    Watch time <em>{timePct}%</em>
                  </dt>
                  <dd>
                    {formatMinutes(watchedMin)}
                    <small>/{formatMinutes(totalMin)}</small>
                  </dd>
                  <div className="kbar">
                    <i style={{ width: `${timePct}%` }} />
                  </div>
                  <p className="ks">
                    {leftMin > 0 ? `${formatMinutes(leftMin)} left (~${Math.ceil(leftMin / 120)}d at 2h/d)` : "All caught up!"}
                  </p>
                </div>

                <div>
                  <dt>
                    Episodes <em>{epsPct}%</em>
                  </dt>
                  <dd>
                    {epsDone}
                    <small>/{epsTotal}</small>
                  </dd>
                  <div className="kbar ep">
                    <i style={{ width: `${epsPct}%` }} />
                  </div>
                  <p className="ks">{epsTotal - epsDone} episodes remaining</p>
                </div>

                <div>
                  <dt>
                    Coming soon <em>{upcoming.length}</em>
                  </dt>
                  {nextUp ? (
                    <>
                      <dd className="kup">
                        <button type="button" onClick={() => jumpTo(nextUp.id)} title={`Jump to ${nextUp.title}`}>
                          {nextUp.title}
                        </button>
                      </dd>
                      <p className="ks">
                        <b>{formatDate(nextUp.date)}</b> · {nextUp.group.n}
                      </p>
                    </>
                  ) : (
                    <dd>0</dd>
                  )}
                </div>
              </dl>
            </div>

            {byCat.length > 0 && (
              <div className="cbar" aria-label="Progress by format">
                {byCat.map((cat) => (
                  <span className="cc" key={cat.code}>
                    <u className={`tdot ct-${cat.code}`} />
                    {cat.label}
                    <b>
                      {cat.done}/{cat.total}
                    </b>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div id="brk" className="sright">
            <GroupBlock heading="MCU Phases" groups={GROUPS.filter(isPhase)} released={released} progress={progress} />
            <GroupBlock
              heading="Other Studios & TV"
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
