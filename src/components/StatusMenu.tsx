"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Title } from "@/lib/catalog";
import type { StatusCode } from "@/lib/progress";

interface Props {
  title: Title;
  anchor: HTMLElement;
  status: StatusCode | "";
  note: string;
  coverUrl: string;
  hasImage: boolean;
  onStatus: (s: StatusCode | "") => void;
  onNote: (n: string) => void;
  onCoverUrl: (url: string) => void;
  onPickImage: () => void;
  onRemoveImage: () => void;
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
  const { title, anchor, status, note, coverUrl, hasImage, onStatus, onNote, onCoverUrl, onPickImage, onRemoveImage, onClose } = props;
  const ref = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [url, setUrl] = useState(coverUrl);
  useEffect(() => setUrl(coverUrl), [coverUrl]);

  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    setPos({
      left: Math.max(8, Math.min(r.left + scrollX, scrollX + document.documentElement.clientWidth - WIDTH - 8)),
      top: r.top + scrollY + Math.min(r.height, 60),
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
    if (!v || /^https?:\/\//i.test(v)) onCoverUrl(v);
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
              if (code === "p") setTimeout(() => noteRef.current?.focus(), 0);
              else onClose();
            }}
          >
            <i />
            {label}
          </button>
        ))}
      {status === "p" && (
        <div>
          <label htmlFor="note">Where you are</label>
          <input
            id="note"
            ref={noteRef}
            placeholder="e.g. Ep 4/9 or 1:02:30"
            maxLength={60}
            defaultValue={note}
            onChange={(e) => onNote(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onClose();
              }
            }}
          />
        </div>
      )}
      <div className="sepm" />
      <button className="mi" onClick={onPickImage}>
        <i />
        Choose cover image…
      </button>
      <div id="urlw">
        <label htmlFor="curl">Cover image URL</label>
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
      </div>
      {(hasImage || coverUrl) && (
        <button className="mi" onClick={() => { onRemoveImage(); onClose(); }}>
          <i />
          Remove cover image
        </button>
      )}
    </div>
  );
}
