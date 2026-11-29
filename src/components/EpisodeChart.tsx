"use client";
import { useCallback, useRef, useState } from "react";
import { formatDate, type Episode } from "@/lib/catalog";

const H = 136;
const M = { l: 26, r: 14, t: 26, b: 22 };

interface Point {
  i: number;
  num: number;
  name: string;
  date: string;
  r: number;
}

/**
 * IMDb rating of each episode as a line, with the best and the worst episode labelled.
 * Hovering (or touching) the chart shows one episode's rating. The episode list below it
 * carries the same numbers as text, so it doubles as the chart's table view.
 */
export default function EpisodeChart({ eps, ratings }: { eps: Episode[]; ratings: Record<string, { r: string | null }> }) {
  const [width, setWidth] = useState(360);
  const [hover, setHover] = useState<number | null>(null);
  const observer = useRef<ResizeObserver | null>(null);

  // A callback ref, because the chart only appears once the ratings have loaded.
  const box = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    const set = () => setWidth(Math.max(200, Math.round(el.clientWidth)));
    set();
    observer.current = new ResizeObserver(set);
    observer.current.observe(el);
  }, []);

  const pts: Point[] = eps.map(([num, name, date], i) => ({ i, num, name, date, r: parseFloat(ratings[num]?.r ?? "") }));
  const rated = pts.filter((p) => !Number.isNaN(p.r));
  if (rated.length < 3) return null;

  const max = Math.max(...rated.map((p) => p.r));
  const min = Math.min(...rated.map((p) => p.r));
  // Whole numbers at both ends, with some room above the best and below the worst episode.
  const hi = Math.min(10, Math.ceil(max + 0.2));
  const lo = Math.max(0, Math.min(Math.floor(min - 0.4), hi - 2));
  const step = hi - lo > 5 ? 2 : 1;
  const ticks: number[] = [];
  for (let v = hi; v >= lo; v -= step) ticks.push(v);

  const W = width;
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const n = pts.length;
  const x = (i: number) => M.l + (n === 1 ? pw / 2 : (i * pw) / (n - 1));
  const y = (v: number) => M.t + ((hi - v) / (hi - lo)) * ph;
  const base = y(lo);

  // A missing rating breaks the line instead of joining its neighbours.
  const runs: Point[][] = [];
  let run: Point[] = [];
  for (const p of pts) {
    if (Number.isNaN(p.r)) {
      if (run.length) runs.push(run);
      run = [];
    } else run.push(p);
  }
  if (run.length) runs.push(run);
  const line = (r: Point[]) => r.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.r).toFixed(1)}`).join("");
  const area = (r: Point[]) => `${line(r)}L${x(r[r.length - 1].i).toFixed(1)},${base}L${x(r[0].i).toFixed(1)},${base}Z`;

  const best = rated.find((p) => p.r === max)!;
  const worst = max > min ? rated.find((p) => p.r === min)! : null;

  // About eight episode numbers along the bottom; the last episode is always shown.
  const every = Math.max(1, Math.ceil(n / 8));
  const xTicks = pts.filter((p) => (p.i % every === 0 && n - 1 - p.i >= every / 2) || p.i === n - 1);

  /** Where a label pill above a point goes, kept inside the chart. */
  const place = (p: Point, text: string) => {
    const w = text.length * 6.6 + 14;
    return { w, cx: Math.min(Math.max(x(p.i), w / 2 + 1), W - w / 2 - 1), top: y(p.r) - 25 };
  };
  const bestText = `★ ${best.r.toFixed(1)}`;
  const worstText = worst ? worst.r.toFixed(1) : "";
  const b = place(best, bestText);
  const lw = worst ? place(worst, worstText) : null;
  // When the two labels would overlap, only the best episode keeps its label.
  const showWorst = lw && !(Math.abs(b.cx - lw.cx) < (b.w + lw.w) / 2 + 4 && Math.abs(b.top - lw.top) < 20);

  const pill = ({ w, cx, top }: { w: number; cx: number; top: number }, text: string, cls: string) => {
    return (
      <g className={cls}>
        <rect x={cx - w / 2} y={top} width={w} height={18} rx={9} />
        <text x={cx} y={top + 12.5} textAnchor="middle">
          {text}
        </text>
      </g>
    );
  };

  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const left = e.currentTarget.getBoundingClientRect().left;
    const i = Math.round(((e.clientX - left) / pw) * (n - 1));
    const p = pts[Math.min(n - 1, Math.max(0, i))];
    setHover(Number.isNaN(p.r) ? null : p.i);
  };
  const h = hover === null ? null : pts[hover];
  const tipLeft = h ? Math.min(Math.max(x(h.i), 95), W - 95) : 0;
  // The tooltip sits below a high point and above a low one, so it never covers the point itself.
  const tipBelow = h ? y(h.r) < H * 0.55 : true;

  return (
    <figure className="erc" ref={box}>
      <figcaption>IMDb rating by episode</figcaption>
      <div className="ercw">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`IMDb rating by episode, from ${min} (episode ${worst?.num ?? best.num}) to ${max} (episode ${best.num}).`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line className="grid" x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} />
            <text className="yt" x={M.l - 6} y={y(v) + 3.5} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {xTicks.map((p) => (
          <text key={p.i} className="xt" x={x(p.i)} y={H - 6} textAnchor="middle">
            {p.num}
          </text>
        ))}
        {runs.map((r, k) => (
          <g key={k}>
            <path className="area" d={area(r)} />
            <path className="ln" d={line(r)} />
          </g>
        ))}
        {h && <line className="cross" x1={x(h.i)} x2={x(h.i)} y1={M.t - 4} y2={base} />}
        {[best, worst, h].map((p, k) => p && <circle key={k} className="dot" cx={x(p.i)} cy={y(p.r)} r={4.5} />)}
        {showWorst && lw && pill(lw, worstText, "lo")}
        {pill(b, bestText, "hi")}
        <rect
          className="hit"
          x={M.l}
          y={0}
          width={pw}
          height={H}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {h && (
        <div
          className={`erct${tipBelow ? "" : " up"}`}
          style={{ left: tipLeft, top: tipBelow ? y(h.r) + 12 : y(h.r) - 12 }}
          aria-hidden="true"
        >
          <b>
            E{h.num} · {h.name || `Episode ${h.num}`}
          </b>
          <span>
            ★ {h.r.toFixed(1)} · {formatDate(h.date)}
          </span>
        </div>
      )}
      </div>
    </figure>
  );
}
