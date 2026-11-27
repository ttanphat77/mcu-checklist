"use client";
import { useEffect, useRef, useState } from "react";
import { TITLES, type Title } from "@/lib/catalog";
import { FILTER_GROUPS, isOn, matchesQuery, passes } from "@/lib/filters";
import { tally, type Progress, type UiState } from "@/lib/progress";
import { stickyTop } from "@/lib/scroll";

const MINI_R = 41;
const MINI_C = 2 * Math.PI * MINI_R;

interface Props {
  ui: UiState;
  setUi: (u: Partial<UiState>) => void;
  progress: Progress;
  pool: Title[];
}

export default function Toolbar({ ui, setUi, progress, pool }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const fpRef = useRef<HTMLDivElement>(null);
  const [showRing, setShowRing] = useState(false);
  const q = ui.query.trim().toLowerCase();

  // The narrow-screen outline sticks right below the toolbar; tell CSS how tall the toolbar is.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const set = () => document.documentElement.style.setProperty("--barh", `${bar.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const check = () => {
      const ring = document.querySelector<HTMLElement>("header .ring");
      setShowRing(ring ? ring.getBoundingClientRect().bottom < 36 : window.scrollY > 260);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  const released = pool.filter((t) => !t.upcoming);
  const c = tally(progress, released);
  const total = released.length - c.k;
  const pct = total ? Math.round((c.d / total) * 100) : 0;
  const fd = total ? c.d / total : 0;
  const fp = total ? c.p / total : 0;
  const toggle = (g: string, c: string) => {
    const k = `${g}:${c}`;
    setUi({ off: ui.off.includes(k) ? ui.off.filter((z) => z !== k) : [...ui.off, k] });
  };
  const all = (g: string) => setUi({ off: ui.off.filter((z) => !z.startsWith(`${g}:`)) });
  const none = (g: string) => {
    const grp = FILTER_GROUPS.find((x) => x.key === g)!;
    setUi({ off: [...ui.off.filter((z) => !z.startsWith(`${g}:`)), ...grp.options.map((o) => `${g}:${o[0]}`)] });
  };
  const toggleFilters = () => {
    const barH = stickyTop();
    if (ui.filtersOpen && fpRef.current) {
      if (fpRef.current.getBoundingClientRect().bottom <= barH + 8) {
        window.scrollTo({ top: fpRef.current.getBoundingClientRect().top + window.scrollY - barH - 8, behavior: "smooth" });
        return;
      }
      setUi({ filtersOpen: false });
      return;
    }
    setUi({ filtersOpen: true });
    requestAnimationFrame(() => {
      if (!fpRef.current) return;
      const top = fpRef.current.getBoundingClientRect().top;
      if (top < barH) {
        window.scrollTo({ top: top + window.scrollY - barH - 8, behavior: "smooth" });
      }
    });
  };

  return (
    <>
      <div className="bar pad" ref={barRef}>
        <div className="wrap">
          <div className="ctl">
            <button
              type="button"
              className={`mring${showRing ? " on" : ""}`}
              title={`${c.d} of ${total} watched (${pct}% complete)`}
              aria-label={`${pct}% complete, ${c.d} of ${total} watched. Scroll to stats`}
              tabIndex={showRing ? 0 : -1}
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r={MINI_R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="11" />
                <circle cx="50" cy="50" r={MINI_R} fill="none" stroke="var(--yel)" strokeWidth="11" strokeDasharray={`${MINI_C * (fd + fp)} ${MINI_C}`} />
                <circle cx="50" cy="50" r={MINI_R} fill="none" stroke="#fff" strokeWidth="11" strokeDasharray={`${MINI_C * fd} ${MINI_C}`} />
              </svg>
              <b>{pct}%</b>
            </button>
            <div className="tabs" role="tablist" aria-label="Sort order">
              <button role="tab" aria-selected={ui.view === "phase"} onClick={() => setUi({ view: "phase" })}>
                By Phase
              </button>
              <button role="tab" aria-selected={ui.view === "timeline"} onClick={() => setUi({ view: "timeline" })}>
                Story timeline
              </button>
            </div>
            <input
              type="search"
              placeholder="Search movies, series…"
              aria-label="Search"
              value={ui.query}
              onChange={(e) => setUi({ query: e.target.value })}
            />
            {ui.view === "phase" && (
              <div className="mode" role="group" aria-label="Display">
                <button aria-pressed={ui.layout === "grid"} onClick={() => setUi({ layout: "grid" })}>
                  Grid
                </button>
                <button aria-pressed={ui.layout === "list"} onClick={() => setUi({ layout: "list" })}>
                  List
                </button>
              </div>
            )}
            <button className="ghost ftg" aria-expanded={ui.filtersOpen} onClick={toggleFilters}>
              Filters {ui.off.length > 0 && <span id="fn">{ui.off.length} off</span>}
            </button>
            {ui.off.length > 0 && (
              <button className="lnk" onClick={() => setUi({ off: [] })}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {ui.filtersOpen && (
        <div className="pad">
          <div className="wrap">
            <div className="fp" ref={fpRef} role="region" aria-label="Filters">
              <div className="fgrid">
                {FILTER_GROUPS.map((g) => (
                  <div className="fgp" role="group" aria-label={g.name} key={g.key}>
                    <div className="gh">
                      <b>{g.name}</b>
                      <span>
                        <button className="lnk" onClick={() => all(g.key)}>All</button> ·{" "}
                        <button className="lnk" onClick={() => none(g.key)}>None</button>
                      </span>
                    </div>
                    <div className={`fopts${g.options.length > 4 ? " two" : ""}`}>
                      {g.options.map(([code, label]) => {
                        const n = TITLES.filter((t) => g.value(t, progress) === code && passes(t, progress, ui.off, g.key) && matchesQuery(t, q)).length;
                        return (
                          <button className="opt" key={code} aria-pressed={isOn(ui.off, g.key, code)} onClick={() => toggle(g.key, code)}>
                            <i />
                            <span>
                              {g.key === "t" && <u className={`tdot ct-${code}`} />}
                              {label}
                            </span>
                            <em>{n}</em>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
