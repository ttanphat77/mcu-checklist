"use client";
import { GROUPS, GROUP_SHORT, RUNTIMES, formatMinutes, isPhase, type Group, type Title } from "@/lib/catalog";
import { partialMinutes, statusOf, tally, type Progress } from "@/lib/progress";

const R = 44;
const C = 2 * Math.PI * R;

function GroupRow({ group, released, progress }: { group: Group; released: Title[]; progress: Progress }) {
  const list = released.filter((t) => t.group === group);
  const c = tally(progress, list);
  const total = list.length - c.k;
  if (!total) return null;
  const d = (c.d / total) * 100, p = (c.p / total) * 100;
  return (
    <div className={`br${c.d === total ? " done" : ""}`} title={`${group.n}: ${c.d} of ${total} watched`}>
      <span>{GROUP_SHORT[group.id] ?? group.n}</span>
      <div className="bt">
        <i style={{ width: `${d}%` }} />
        <u style={{ left: `${d}%`, width: `${p}%` }} />
      </div>
      <em>
        {c.d}/{total}
      </em>
    </div>
  );
}

function Block({ heading, groups, released, progress }: { heading: string; groups: Group[]; released: Title[]; progress: Progress }) {
  const list = released.filter((t) => groups.includes(t.group));
  if (!list.length) return null;
  const c = tally(progress, list);
  return (
    <div className="bg">
      <h3>
        {heading}
        <span>
          {c.d} of {list.length - c.k} watched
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
  const fd = total ? c.d / total : 0, fp = total ? c.p / total : 0;
  const live = released.filter((t) => statusOf(progress, t) !== "k");
  const watchedMin = live.reduce((a, t) => a + (statusOf(progress, t) === "d" ? RUNTIMES[t.title] ?? 0 : partialMinutes(progress, t)), 0);
  const left = live.filter((t) => statusOf(progress, t) !== "d");
  const leftMin = left.reduce((a, t) => a + Math.max(0, (RUNTIMES[t.title] ?? 0) - partialMinutes(progress, t)), 0);
  const untimed = left.filter((t) => !RUNTIMES[t.title]).length;

  return (
    <header className="pad">
      <div className="wrap">
        <div className="htop">
          <div>
            <h1>
              Checklist <em>MCU</em>
            </h1>
            <p className="sub">
              Every Marvel Cinematic Universe film and series, plus the Marvel TV, Netflix, Fox, Sony and New Line titles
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
              <dt>Watched</dt>
              <dd>
                {c.d}
                <small>of {total}</small>
              </dd>
            </div>
            <div>
              <dt>Time watched</dt>
              <dd>{formatMinutes(watchedMin)}</dd>
            </div>
            <div>
              <dt>Watching / skipped</dt>
              <dd>
                {c.p}
                <small>/</small> {c.k}
              </dd>
            </div>
            <div>
              <dt>Time left</dt>
              <dd>
                {formatMinutes(leftMin)}
                {untimed > 0 && <small className="u">plus {untimed} without runtime</small>}
              </dd>
            </div>
            <div>
              <dt>Titles left</dt>
              <dd>{total - c.d}</dd>
            </div>
            <div>
              <dt>Coming soon</dt>
              <dd>{pool.filter((t) => t.upcoming).length}</dd>
            </div>
          </dl>
          <div className="brk">
            <div id="brk">
              <Block heading="MCU phases" groups={GROUPS.filter(isPhase)} released={released} progress={progress} />
              <Block heading="Other studios & TV" groups={GROUPS.filter((g) => !isPhase(g))} released={released} progress={progress} />
            </div>
            <div className="kk">
              <i className="w" />
              Watched <i className="p" />
              Watching
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
