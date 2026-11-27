import { category, studio, type Title } from "./catalog";
import { statusOf, type Progress } from "./progress";

export interface FilterGroup {
  key: "t" | "s" | "w";
  name: string;
  options: [string, string][];
  value: (t: Title, p: Progress) => string;
}

export const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "t",
    name: "Type",
    options: [["f", "Movie"], ["s", "Series"], ["a", "Animated"], ["sp", "Special"], ["o", "One-Shot"]],
    value: (t) => category(t),
  },
  {
    key: "s",
    name: "Studio",
    options: [
      ["ms", "Marvel Studios"], ["mt", "Marvel Television"], ["ma", "Marvel Animation"], ["nf", "Marvel TV · Netflix"],
      ["tv", "Marvel TV (ABC, Hulu, Freeform)"], ["fx", "20th Century Fox"], ["so", "Sony Pictures"], ["nl", "New Line Cinema"],
    ],
    value: (t) => studio(t)[1],
  },
  {
    key: "w",
    name: "Status",
    options: [["n", "Not watched"], ["p", "Watching"], ["d", "Watched"], ["k", "Skipped"]],
    value: (t, p) => statusOf(p, t) || "n",
  },
];

export const isOn = (off: string[], group: string, code: string) => !off.includes(`${group}:${code}`);

/**
 * Drops hidden-filter entries whose option no longer exists (for example "t:tv" after the
 * Legacy Marvel TV type was removed). Such an entry would keep "1 off" in the toolbar with
 * no option to turn back on.
 */
export const cleanOff = (off: string[]) =>
  off.filter((k) => {
    const [g, c] = k.split(":");
    return FILTER_GROUPS.some((x) => x.key === g && x.options.some(([code]) => code === c));
  });

/** Passes every filter group except `skip` (used for the per-option counts). */
export const passes = (t: Title, p: Progress, off: string[], skip?: string) =>
  FILTER_GROUPS.every((g) => g.key === skip || isOn(off, g.key, g.value(t, p)));

export const matchesQuery = (t: Title, q: string) => !q || t.title.toLowerCase().includes(q);
