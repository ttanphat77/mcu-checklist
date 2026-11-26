"use client";
import { useEffect, useRef } from "react";
import { EPISODES, formatDate, formatMinutes, studio, type Title } from "@/lib/catalog";
import Cover from "./Cover";
import { useChecklist } from "./context";

interface Props {
  title: Title;
  watched: number[];
  onChange: (episodes: number[]) => void;
  onClose: () => void;
}

export default function EpisodeDrawer({ title, watched, onChange, onClose }: Props) {
  const { status, imageFor } = useChecklist();
  const closeRef = useRef<HTMLButtonElement>(null);
  const eps = EPISODES[title.title];

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", esc);
      prevFocus?.focus();
    };
  }, [onClose]);

  const n = eps.length;
  const done = watched.length;
  const left = eps.filter((e) => !watched.includes(e[0])).reduce((a, e) => a + e[3], 0);
  const next = eps.find((e) => !watched.includes(e[0]));
  const first = eps[0][2], last = eps[n - 1][2];

  return (
    <div className="ed" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="edp" role="dialog" aria-modal="true" aria-labelledby="edt">
        <div className="eh">
          <Cover title={title} status={status(title)} image={imageFor(title)} plain />
          <div>
            <h2 id="edt">{title.title}</h2>
            <p>
              {studio(title)[0]} · {formatDate(first)}
              {n > 1 && last !== first ? ` to ${formatDate(last)}` : ""}
            </p>
          </div>
          <button className="ex" ref={closeRef} aria-label="Close" onClick={onClose}>
            ×
          </button>
          <div className="ep">
            <div className="bt">
              <i style={{ width: `${(done / n) * 100}%` }} />
            </div>
            <span>
              {done} of {n} episodes · {formatMinutes(left)} left
            </span>
          </div>
          <div className="ea">
            <button className="pri" onClick={() => onChange(eps.map((e) => e[0]))}>
              Mark all watched
            </button>
            <button onClick={() => onChange([])}>Clear episodes</button>
          </div>
        </div>
        <ol className="el">
          {eps.map(([num, name, date, mins]) => {
            const on = watched.includes(num);
            return (
              <li key={num}>
                <button
                  className={`er${next && next[0] === num ? " enx" : ""}`}
                  aria-pressed={on}
                  onClick={() => onChange(on ? watched.filter((z) => z !== num) : [...watched, num])}
                >
                  <i />
                  <b>E{num}</b>
                  <span className="en">
                    {name || `Episode ${num}`}
                    <small>{formatDate(date)}</small>
                  </span>
                  <em>{mins ? `${mins} min` : ""}</em>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
