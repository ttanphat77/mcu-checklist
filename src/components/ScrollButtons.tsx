"use client";
import { useEffect, useState } from "react";
import { scrollBelowBars, stickyTop } from "@/lib/scroll";

/** How close to the top (in px) counts as already being there. */
const EDGE = 200;
/** Upcoming cards are marked with the `up` class in both views. */
const UPCOMING = "#out .up";

function scrollToY(top: number) {
  scrollTo({ top, behavior: "smooth" });
}

/**
 * Scrolls to the next upcoming title below the sticky toolbar. After the last one it goes
 * back to the first, so repeated clicks walk through them (they are spread out in the timeline).
 * At the bottom of the page the page cannot scroll any further, so the titles still below the bars
 * are already in view; then it goes back to the first one instead of doing nothing.
 */
function goToUpcoming() {
  const list = [...document.querySelectorAll<HTMLElement>(UPCOMING)];
  if (!list.length) return;
  const bars = stickyTop();
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const below = atBottom ? undefined : list.find((el) => el.getBoundingClientRect().top > bars + 40);
  scrollBelowBars(below ?? list[0]);
}

export default function ScrollButtons() {
  const [atTop, setAtTop] = useState(true);
  const [hasUpcoming, setHasUpcoming] = useState(false);

  useEffect(() => {
    const update = () => {
      setAtTop(scrollY < EDGE);
      setHasUpcoming(Boolean(document.querySelector(UPCOMING)));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    // The page changes size when progress loads, the view switches or filters change.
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
      <button hidden={!hasUpcoming} aria-label="Go to upcoming titles" title="Go to upcoming titles" onClick={goToUpcoming}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4" />
        </svg>
      </button>
    </div>
  );
}
