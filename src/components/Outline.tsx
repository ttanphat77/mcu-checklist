"use client";
import { useEffect, useRef, useState } from "react";
import { scrollBelowBars, stickyTop } from "@/lib/scroll";

export interface OutlineItem {
  id: string;
  label: string;
  title?: string;
  done: number;
  total: number;
}

/**
 * Jump list of the sections on the page (phases or eras) with their progress. On wide screens it
 * is a sticky sidebar; at 860px and below CSS turns it into a sticky row of chips that scrolls
 * sideways, and on phones it starts with a search button (the toolbar does not stick there).
 */
export default function Outline({ items, label }: { items: OutlineItem[]; label: string }) {
  const [active, setActive] = useState<string>(items[0]?.id ?? "");
  const picked = useRef<{ id: string; y: number; until: number } | null>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!items.length) return;
    const clearPicked = () => {
      if (picked.current && Date.now() >= picked.current.until) picked.current = null;
    };
    const update = () => {
      const p = picked.current;
      if (p) {
        if (Date.now() < p.until || Math.abs(window.scrollY - p.y) <= 12) {
          setActive(p.id);
          return;
        }
        picked.current = null;
      }
      const line = stickyTop() + 72;
      let cur = items[0].id;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= line) cur = it.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10;
      if (atBottom && items.length > 1) {
        const last = items[items.length - 1];
        const el = document.getElementById(last.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.65) cur = last.id;
      }
      setActive(cur);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("wheel", clearPicked, { passive: true });
    window.addEventListener("touchmove", clearPicked, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("wheel", clearPicked);
      window.removeEventListener("touchmove", clearPicked);
    };
  }, [items]);

  // In the chip row, keep the current section's chip in view.
  useEffect(() => {
    const n = nav.current;
    if (!n || n.scrollWidth <= n.clientWidth + 1) return;
    const b = n.querySelector<HTMLElement>('[aria-current="true"]');
    if (b) n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  if (!items.length) return null;

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    picked.current = { id, y: scrollBelowBars(el), until: Date.now() + 750 };
    setActive(id);
  };

  /** Phones only (CSS hides it elsewhere): bring the toolbar back and put the cursor in search. */
  const toSearch = () => {
    const bar = document.querySelector<HTMLElement>(".bar");
    const input = bar?.querySelector<HTMLInputElement>('input[type="search"]');
    if (!bar || !input) return;
    window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
    input.focus({ preventScroll: true });
  };

  return (
    <nav className="ol" aria-label={label} ref={nav}>
      <button type="button" className="ols" aria-label="Search titles" title="Search" onClick={toSearch}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      </button>
      {items.map((it) => {
        const pct = it.total ? (it.done / it.total) * 100 : 0;
        const allDone = it.total > 0 && it.done === it.total;
        return (
          <button
            key={it.id}
            type="button"
            className={allDone ? "done" : undefined}
            title={`${it.title ?? it.label} (${it.done}/${it.total} watched)`}
            aria-current={active === it.id ? "true" : undefined}
            onClick={() => jump(it.id)}
          >
            <span className="olt">
              <span>{it.label}</span>
              <em>
                {it.done}/{it.total}
              </em>
            </span>
            <span className="olb">
              <i style={{ width: `${pct}%` }} />
            </span>
          </button>
        );
      })}
    </nav>
  );
}
