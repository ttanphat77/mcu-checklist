"use client";
import { useRef } from "react";
import { TITLES } from "@/lib/catalog";
import { FILTER_GROUPS, isOn, matchesQuery, passes } from "@/lib/filters";
import type { Progress, UiState } from "@/lib/progress";

interface Props {
  ui: UiState;
  setUi: (u: Partial<UiState>) => void;
  progress: Progress;
  shownCount: number;
  onAddImages: (files: File[]) => void;
  onCoverUrls: () => void;
  onTransfer: () => void;
  onReset: () => void;
}

export default function Toolbar({ ui, setUi, progress, shownCount, onAddImages, onCoverUrls, onTransfer, onReset }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const q = ui.query.trim().toLowerCase();
  const toggle = (g: string, c: string) => {
    const k = `${g}:${c}`;
    setUi({ off: ui.off.includes(k) ? ui.off.filter((z) => z !== k) : [...ui.off, k] });
  };
  const all = (g: string) => setUi({ off: ui.off.filter((z) => !z.startsWith(`${g}:`)) });
  const none = (g: string) => {
    const grp = FILTER_GROUPS.find((x) => x.key === g)!;
    setUi({ off: [...ui.off.filter((z) => !z.startsWith(`${g}:`)), ...grp.options.map((o) => `${g}:${o[0]}`)] });
  };

  return (
    <div className="bar pad">
      <div className="wrap">
        <div className="ctl">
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
            placeholder="Search films, series…"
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
          <button className="ghost ftg" aria-expanded={ui.filtersOpen} onClick={() => setUi({ filtersOpen: !ui.filtersOpen })}>
            Filters {ui.off.length > 0 && <span id="fn">{ui.off.length} off</span>}
          </button>
          {ui.off.length > 0 && (
            <button className="lnk" onClick={() => setUi({ off: [] })}>
              Clear
            </button>
          )}
        </div>

        {ui.filtersOpen && (
          <div className="fp" role="region" aria-label="Filters">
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
                  {g.options.map(([code, label]) => {
                    const n = TITLES.filter((t) => g.value(t, progress) === code && passes(t, progress, ui.off, g.key) && matchesQuery(t, q)).length;
                    return (
                      <button className="opt" key={code} aria-pressed={isOn(ui.off, g.key, code)} onClick={() => toggle(g.key, code)}>
                        <i />
                        <span>{label}</span>
                        <em>{n}</em>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="ftools">
              <span className="cnt">{shownCount} titles</span>
              {ui.off.length > 0 && (
                <button className="lnk" onClick={() => setUi({ off: [] })}>
                  Clear all filters
                </button>
              )}
              <span className="grow" />
              <button className="imp" onClick={() => fileRef.current?.click()}>
                Add cover images
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  onAddImages([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
              <button className="imp" onClick={onCoverUrls}>Cover image URLs</button>
              <button className="imp" onClick={onTransfer}>Export / import</button>
              <button className="rst" onClick={onReset}>Reset progress</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
