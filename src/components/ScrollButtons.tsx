"use client";
import { useEffect, useState } from "react";

/** How close to an edge (in px) counts as already being there. */
const EDGE = 200;

function scrollToY(top: number) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
}

export default function ScrollButtons() {
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(true);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setAtTop(scrollY < EDGE);
      setAtBottom(scrollY > max - EDGE);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    // The page grows after saved progress loads and when filters change.
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="sbtn">
      <button hidden={atTop} aria-label="Scroll to top" title="Scroll to top" onClick={() => scrollToY(0)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
      <button
        hidden={atBottom}
        aria-label="Scroll to bottom"
        title="Scroll to bottom"
        onClick={() => scrollToY(document.documentElement.scrollHeight)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
