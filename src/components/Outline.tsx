"use client";
import { useEffect, useRef, useState } from "react";

export interface OutlineItem {
  id: string;
  label: string;
  title?: string;
  done: number;
  total: number;
}

export default function Outline({ items, label }: { items: OutlineItem[]; label: string }) {
  const [active, setActive] = useState<string>(items[0]?.id ?? "");
  const picked = useRef<{ id: string; y: number; until: number } | null>(null);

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
      const bar = document.querySelector<HTMLElement>(".bar")?.offsetHeight ?? 58;
      const line = bar + 72;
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

  if (!items.length) return null;

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const bar = document.querySelector<HTMLElement>(".bar")?.offsetHeight ?? 58;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = Math.max(0, Math.min(maxScroll, el.getBoundingClientRect().top + window.scrollY - bar - 16));
    picked.current = { id, y: targetY, until: Date.now() + 750 };
    setActive(id);
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  return (
    <nav className="ol" aria-label={label}>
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
