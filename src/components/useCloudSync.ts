"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { firebaseEnabled, loadFirebase, type Fb } from "@/lib/firebase";
import { parseData, seedCovers, type Covers, type Progress } from "@/lib/progress";

/** The part of the app state that follows the user between devices. */
export interface Synced {
  progress: Progress;
  covers: Covers;
  off: string[];
}
export type SyncState = "loading" | "synced" | "saving" | "error";
export interface Account {
  name: string;
  photo: string;
}

// Which account this browser's saved progress belongs to, and whether it has
// changes the account has not confirmed yet (for example the tab closed mid-save).
const LINK = "mcu-sync-uid";
const DIRTY = "mcu-sync-dirty";
const getLs = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const setLs = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* storage blocked: sync still works for this visit */
  }
};

/** Same shape as the export code, so one validator covers both. */
const toDoc = (d: Synced) => ({ v: 2, S: d.progress, COV: d.covers, off: d.off });
const fromDoc = (o: unknown): Synced => {
  const r = parseData(o as Parameters<typeof parseData>[0]);
  return { progress: r.progress, covers: r.covers ?? {}, off: r.off ?? [] };
};

/** JSON with sorted keys, so data read back from Firestore compares equal to what was written. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`)
      .join(",")}}`;
  return JSON.stringify(v);
}
const keyOf = (d: Synced) => stable(toDoc(d));

/**
 * Keeps progress, cover links and filters in the signed-in user's Firestore document
 * `users/{uid}`. Signed out, nothing changes: the app keeps using localStorage.
 *
 * On sign-in:
 * - no cloud copy yet: this browser's progress becomes the account's progress;
 * - first sign-in to this account in this browser: both are merged, the account wins per title;
 * - this browser was already linked to the account: the account's copy wins, unless this
 *   browser still has changes that never reached it.
 */
export function useCloudSync(
  data: Synced,
  ready: boolean,
  apply: (d: Synced) => void,
  toast: (m: string) => void,
) {
  const [account, setAccount] = useState<Account | null>(null);
  const [state, setState] = useState<SyncState>("loading");
  const [loaded, setLoaded] = useState(false);
  const fb = useRef<Fb | null>(null);
  const uid = useRef<string | null>(null);
  const live = useRef(false); // first sync for the current user finished
  const last = useRef(""); // key of what the account holds, as far as we know
  const stopSnap = useRef<(() => void) | null>(null);
  const dataRef = useRef(data);
  const applyRef = useRef(apply);
  const toastRef = useRef(toast);
  dataRef.current = data;
  applyRef.current = apply;
  toastRef.current = toast;

  /** Writes the current state to the account if it differs from what the account holds. */
  const flush = useCallback(async () => {
    const f = fb.current;
    const id = uid.current;
    if (!f || !id || !live.current) return;
    const d = dataRef.current;
    const k = keyOf(d);
    if (k === last.current) {
      setLs(DIRTY, null);
      setState("synced");
      return;
    }
    last.current = k;
    setState("saving");
    try {
      await f.fsMod.setDoc(f.fsMod.doc(f.db, "users", id), { ...toDoc(d), updatedAt: f.fsMod.serverTimestamp() });
      if (uid.current !== id) return;
      if (keyOf(dataRef.current) === k) {
        setLs(DIRTY, null);
        setState("synced");
      }
    } catch {
      if (uid.current !== id) return;
      last.current = "";
      setState("error");
    }
  }, []);

  // Load Firebase once the page is up, then follow the signed-in user.
  useEffect(() => {
    if (!ready || !firebaseEnabled) return;
    let cancelled = false;
    let stopAuth = () => {};

    const onUser = async (u: User | null) => {
      stopSnap.current?.();
      stopSnap.current = null;
      live.current = false;
      uid.current = u?.uid ?? null;
      if (!u) {
        setAccount(null);
        return;
      }
      setAccount({ name: u.displayName || u.email || "Signed in", photo: u.photoURL || "" });
      setState("loading");
      const f = fb.current!;
      const ref = f.fsMod.doc(f.db, "users", u.uid);
      try {
        const snap = await f.fsMod.getDoc(ref);
        if (uid.current !== u.uid) return;
        const remote = snap.exists() ? fromDoc(snap.data()) : null;
        const local = dataRef.current;
        const linked = getLs(LINK) === u.uid;
        const next: Synced = !remote
          ? local
          : linked
            ? getLs(DIRTY)
              ? local
              : remote
            : {
                progress: { ...local.progress, ...remote.progress },
                covers: { ...local.covers, ...remote.covers },
                off: remote.off,
              };
        const k = keyOf(next);
        if (!remote || k !== keyOf(remote))
          await f.fsMod.setDoc(ref, { ...toDoc(next), updatedAt: f.fsMod.serverTimestamp() });
        if (uid.current !== u.uid) return;
        last.current = k;
        setLs(LINK, u.uid);
        setLs(DIRTY, null);
        applyRef.current(next);
        live.current = true;
        setState("synced");
        // Changes made on other devices arrive here.
        stopSnap.current = f.fsMod.onSnapshot(
          ref,
          (s) => {
            if (s.metadata.hasPendingWrites || !s.exists()) return;
            const d = fromDoc(s.data());
            const dk = keyOf(d);
            if (dk === last.current) return;
            last.current = dk;
            applyRef.current(d);
          },
          () => setState("error"),
        );
      } catch {
        if (uid.current === u.uid) setState("error");
      }
    };

    loadFirebase()
      .then((f) => {
        if (cancelled) return;
        fb.current = f;
        stopAuth = f.authMod.onAuthStateChanged(f.auth, (u) => void onUser(u));
        setLoaded(true);
      })
      .catch(() => setState("error"));

    return () => {
      cancelled = true;
      stopAuth();
      stopSnap.current?.();
    };
  }, [ready]);

  // Save local changes to the account shortly after they happen.
  useEffect(() => {
    if (!live.current || !uid.current) return;
    if (keyOf(data) === last.current) return;
    setLs(DIRTY, "1");
    setState("saving");
    const t = window.setTimeout(() => void flush(), 500);
    return () => window.clearTimeout(t);
  }, [data.progress, data.covers, data.off, flush]); // eslint-disable-line react-hooks/exhaustive-deps

  // Don't wait for the timer when the tab is being hidden or closed.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const signIn = useCallback(async () => {
    const f = fb.current;
    if (!f) return;
    const provider = new f.authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await f.authMod.signInWithPopup(f.auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
      toastRef.current(
        code === "auth/popup-blocked"
          ? "The browser blocked the sign-in window. Allow pop-ups for this site and try again."
          : "Sign-in failed. Please try again.",
      );
    }
  }, []);

  /** Signs out and clears this browser, so the next person starts empty. The account keeps everything. */
  const signOut = useCallback(async () => {
    const f = fb.current;
    if (!f) return;
    await flush();
    stopSnap.current?.();
    stopSnap.current = null;
    live.current = false;
    uid.current = null;
    await f.authMod.signOut(f.auth);
    setLs(LINK, null);
    setLs(DIRTY, null);
    applyRef.current({ progress: {}, covers: seedCovers(), off: [] });
    toastRef.current("Signed out. Your progress stays saved in your account.");
  }, [flush]);

  return { enabled: firebaseEnabled, loaded, account, state, signIn, signOut };
}
