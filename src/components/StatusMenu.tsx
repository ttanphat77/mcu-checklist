"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Title } from "@/lib/catalog";
import type { StatusCode } from "@/lib/progress";

interface Props {
  title: Title;
  anchor: HTMLElement;
  status: StatusCode | "";
  onStatus: (s: StatusCode | "") => void;
  /** The admin's cover field: the link everyone sees, and how to change it. Others get no cover field. */
  coverUrl?: string;
  onCoverUrl?: (url: string) => void;
  /** For a series: how many episodes are watched, and how to open the episode list. */
  episodes?: { seen: number; total: number };
  onEpisodes?: () => void;
  onClose: () => void;
}

const OPTIONS: [StatusCode | "", string, string][] = [
  ["", "Not watched", "mn"],
  ["p", "Watching", "mp"],
  ["d", "Watched", "md"],
  ["k", "Skipped", "mk"],
];
const WIDTH = 240;

export default function StatusMenu(props: Props) {
  const { title, anchor, status, coverUrl, onStatus, onCoverUrl, episodes, onEpisodes, onClose } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [url, setUrl] = useState(coverUrl ?? "");
  useEffect(() => setUrl(coverUrl ?? ""), [coverUrl]);

  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const h = ref.current?.offsetHeight ?? 320;
    const fitsBelow = r.bottom + h + 8 <= window.innerHeight;
    setPos({
      left: Math.max(8, Math.min(r.left + scrollX, scrollX + document.documentElement.clientWidth - WIDTH - 8)),
      top: fitsBelow ? r.top + scrollY + Math.min(r.height, 60) : Math.max(scrollY + 8, r.top + scrollY - h - 4),
    });
  }, [anchor]);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("[aria-checked=true]")?.focus({ preventScroll: true });
    const outside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", esc);
      anchor.focus();
    };
    // Focus once when the menu opens for this anchor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor]);

  const commitUrl = () => {
    const v = url.trim();
    if (onCoverUrl && v !== (coverUrl ?? "") && (!v || /^https?:\/\//i.test(v))) onCoverUrl(v);
  };

  return (
    <div className="menu open" ref={ref} role="menu" aria-label={`Status for ${title.title}`} style={{ left: pos.left, top: pos.top }}>
      <div className="mt">{title.title}</div>
      {!title.upcoming &&
        OPTIONS.map(([code, label, cls]) => (
          <button
            key={label}
            role="menuitemradio"
            className={cls}
            aria-checked={status === code}
            onClick={() => {
              onStatus(code);
              onClose();
            }}
          >
            <i />
            {label}
          </button>
        ))}
      {episodes && onEpisodes && (
        <>
          <div className="sepm" />
          <button role="menuitem" className="mep" onClick={onEpisodes}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2.5 4h1.5M6.5 4h7M2.5 8h1.5M6.5 8h7M2.5 12h1.5M6.5 12h7" />
            </svg>
            Episodes
            <em>
              {episodes.seen}/{episodes.total}
            </em>
          </button>
        </>
      )}
      {onCoverUrl && (
        <>
      <div className="sepm" />
      <div id="urlw">
        <label htmlFor="curl">Cover image URL (for everyone)</label>
        <input
          id="curl"
          type="url"
          placeholder="https://…"
          spellCheck={false}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onBlur={commitUrl}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitUrl();
              onClose();
            }
          }}
        />
        <p className="urlh">Clear it to go back to the default poster.</p>
      </div>
        </>
      )}
    </div>
  );
}
