/**
 * Height of the bars stuck to the top of the window: the toolbar (sticky on wider screens) and,
 * on narrow screens, the horizontal outline. Only full-width sticky bars count; the desktop
 * outline is a narrow sidebar and covers nothing above the content.
 */
export function stickyTop() {
  let h = 0;
  for (const el of document.querySelectorAll<HTMLElement>(".bar, .ol")) {
    const cs = getComputedStyle(el);
    if (cs.position !== "sticky" || cs.display === "none") continue;
    if (el.getBoundingClientRect().width < window.innerWidth * 0.6) continue;
    h += el.offsetHeight;
  }
  return h;
}

/** Scrolls so `el` sits just below the sticky bars. */
export function scrollBelowBars(el: Element, gap = 16) {
  const top = el.getBoundingClientRect().top + window.scrollY - stickyTop() - gap;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const y = Math.max(0, Math.min(max, top));
  window.scrollTo({ top: y, behavior: "smooth" });
  return y;
}
