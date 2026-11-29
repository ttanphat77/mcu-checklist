"use client";
import { useCallback, useEffect, useState } from "react";
import { BY_ID } from "@/lib/catalog";
import { firebaseEnabled, loadFirebase } from "@/lib/firebase";
import type { Covers } from "@/lib/progress";

// The last known copy, so a returning visitor sees the shared covers before Firestore answers.
const CACHE = "mcu-site-cov";

function valid(o: unknown): Covers {
  const out: Covers = {};
  if (o && typeof o === "object")
    for (const [k, v] of Object.entries(o)) if (BY_ID[k] && typeof v === "string" && /^https?:\/\//i.test(v)) out[k] = v;
  return out;
}

/**
 * Cover links that replace posters.json for everyone, from Firestore `site/posters`.
 * Only the admin changes them (see lib/admin.ts). Changes reach every open page at once.
 */
export function useSitePosters(ready: boolean) {
  const [posters, setPosters] = useState<Covers>({});

  useEffect(() => {
    if (!ready) return;
    try {
      setPosters(valid(JSON.parse(localStorage.getItem(CACHE) || "{}")));
    } catch {
      /* no cache yet */
    }
    if (!firebaseEnabled) return;
    let stop = () => {};
    let cancelled = false;
    loadFirebase()
      .then((f) => {
        if (cancelled) return;
        stop = f.fsMod.onSnapshot(
          f.fsMod.doc(f.db, "site", "posters"),
          (s) => {
            const next = valid(s.exists() ? s.data().COV : {});
            setPosters(next);
            try {
              localStorage.setItem(CACHE, JSON.stringify(next));
            } catch {
              /* storage blocked: the shared covers still show for this visit */
            }
          },
          () => {
            /* offline or refused: keep the cached copy */
          },
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stop();
    };
  }, [ready]);

  /** Sets the shared cover link of a title; an empty url goes back to the poster in posters.json. */
  const setPoster = useCallback(async (id: string, url: string) => {
    const f = await loadFirebase();
    await f.fsMod.setDoc(
      f.fsMod.doc(f.db, "site", "posters"),
      { COV: { [id]: url || f.fsMod.deleteField() }, updatedAt: f.fsMod.serverTimestamp() },
      { merge: true },
    );
  }, []);

  return { posters, setPoster };
}
