// Cover images picked from the user's computer. They are resized in the browser
// and kept in IndexedDB, so they never leave this device.
import { TITLES, type Title } from "./catalog";

const DB_NAME = "mcu-img";
let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      try {
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = () => r.result.createObjectStore("i");
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      } catch (e) {
        reject(e);
      }
    });
  return dbPromise;
}

export async function loadImages(): Promise<Record<string, string>> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const out: Record<string, string> = {};
    const cur = db.transaction("i").objectStore("i").openCursor();
    cur.onsuccess = () => {
      const c = cur.result;
      if (c) {
        out[String(c.key)] = c.value as string;
        c.continue();
      } else resolve(out);
    };
    cur.onerror = () => reject(cur.error);
  });
}

async function tx(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => void) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const t = db.transaction("i", mode);
    fn(t.objectStore("i"));
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}
export const putImage = (id: string, data: string) => tx("readwrite", (s) => s.put(data, id));
export const deleteImage = (id: string) => tx("readwrite", (s) => s.delete(id));

/** Crops and scales a picked image to a 400x600 poster-shaped WebP data URL. */
export function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const W = 400, H = 600;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d")!;
      const r = Math.max(W / img.width, H / img.height);
      g.drawImage(img, (W - img.width * r) / 2, (H - img.height * r) / 2, img.width * r, img.height * r);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/webp", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable image"));
    };
    img.src = url;
  });
}

const norm = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\(season (\d)\)/, " season $1").replace(/\(.*?\)/g, "").replace(/^the /, "").replace(/[^a-z0-9]/g, "");

/** Best title for a file name or a pasted title, e.g. "Loki_Season_2.jpg". */
export function matchTitle(name: string): Title | null {
  const f = norm(name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " "));
  let best: Title | null = null, len = 0;
  for (const t of TITLES) {
    const full = norm(t.title), base = norm(t.title.replace(/\(.*?\)/g, ""));
    const season = t.title.match(/\(Season (\d)\)/);
    for (const c of [full, base]) {
      if (c.length > len && (f.includes(c) || (c.includes(f) && f.length >= 4))) {
        const ambiguous = c === base && season && !new RegExp(`(season|s)${season[1]}`).test(f) &&
          TITLES.some((o) => o !== t && norm(o.title.replace(/\(.*?\)/g, "")) === base);
        if (ambiguous) continue;
        best = t;
        len = c.length;
      }
    }
  }
  return best;
}
