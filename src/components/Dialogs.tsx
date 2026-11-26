"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BY_TITLE, TITLES } from "@/lib/catalog";
import { matchTitle } from "@/lib/images";
import type { Covers } from "@/lib/progress";

function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="dlg open" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      {children}
    </div>
  );
}

async function copy(text: string, toast: (m: string) => void, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast("Copy was blocked; select the text and copy it manually.");
  }
}

export function CoverUrlsDialog({ covers, onApply, onClearAll, onClose, toast }: {
  covers: Covers;
  onApply: (next: Covers) => void;
  onClearAll: () => void;
  onClose: () => void;
  toast: (m: string) => void;
}) {
  const [text, setText] = useState(() =>
    Object.keys(covers).length ? TITLES.filter((t) => covers[t.id]).map((t) => `${t.title}, ${covers[t.id]}`).join("\n") : "",
  );
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const apply = () => {
    const next: Covers = {};
    const miss: string[] = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(/^(.*?)[\t,]+\s*(https?:\/\/[^\s,]+)/i);
      if (!m) {
        if (line.includes("http")) miss.push(line.slice(0, 40));
        continue;
      }
      if (/imdb\.com\/find/i.test(m[2])) continue;
      const name = m[1].trim().replace(/^"|"$/g, "");
      const t = BY_TITLE[name] ?? TITLES.find((x) => x.title.toLowerCase() === name.toLowerCase()) ?? matchTitle(name);
      if (t) next[t.id] = m[2];
      else miss.push(name);
    }
    onApply(next);
    const n = Object.keys(next).length;
    toast(`Linked ${n} covers.${miss.length ? ` Not matched: ${miss.slice(0, 3).join(", ")}${miss.length > 3 ? "…" : ""}` : ""}`);
    if (n && !miss.length) onClose();
  };

  return (
    <Modal label="Cover image URLs" onClose={onClose}>
      <div className="wd">
        <strong>Cover image URLs</strong>
        <p className="m">
          One title per line, then a comma or tab, then the image link. Copy the title list below, fill in links in a sheet,
          and paste both columns back.
        </p>
        <textarea ref={ref} rows={9} spellCheck={false} placeholder="Iron Man, https://example.com/iron-man.jpg" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row2">
          <button className="y" onClick={apply}>Apply links</button>
          <button onClick={() => copy(TITLES.map((t) => t.title).join("\n"), toast, `Copied ${TITLES.length} titles.`)}>Copy title list</button>
          <button onClick={() => { onClearAll(); setText(""); toast("Removed all cover links."); }}>Remove all links</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  );
}

export function TransferDialog({ code, onImport, onClose, toast }: {
  code: string;
  onImport: (code: string, merge: boolean) => void;
  onClose: () => void;
  toast: (m: string) => void;
}) {
  const [text, setText] = useState(code);
  const [merge, setMerge] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.select(), []);
  return (
    <Modal label="Export or import progress" onClose={onClose}>
      <div className="wd">
        <strong>Export or import progress</strong>
        <p className="m">
          Copy this code to back up your statuses, episode ticks, notes, filters and cover links, then paste it into another
          browser. Codes from the single-file HTML version work here too. Images added from your computer are not included.
        </p>
        <textarea ref={ref} rows={6} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row2">
          <button className="y" onClick={() => copy(text, toast, "Progress code copied.")}>Copy code</button>
          <button onClick={() => onImport(text, merge)}>Import pasted code</button>
          <label className="mg">
            <input type="checkbox" checked={merge} onChange={(e) => setMerge(e.target.checked)} /> Merge with current progress
          </label>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  );
}

export function ResetDialog({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal label="Clear all saved progress" onClose={onClose}>
      <div>
        <strong>Clear all saved progress?</strong>
        <p className="m" style={{ margin: "6px 0 0" }}>This cannot be undone.</p>
        <button className="y" onClick={onConfirm}>Clear</button>
        <button onClick={onClose} autoFocus>Cancel</button>
      </div>
    </Modal>
  );
}
