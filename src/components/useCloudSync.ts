"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentReference } from "firebase/firestore";
import { hasLegacyKeys } from "@/lib/catalog";
import { firebaseEnabled, loadFirebase, type Fb } from "@/lib/firebase";
import { parseData, type Progress } from "@/lib/progress";

/** The part of the app state that follows the user between devices. Covers are shared, not per user. */
export interface Synced {
  progress: Progress;
  off: string[];
}
export type SyncState = "loading" | "synced" | "saving" | "error";

/** Who the progress is saved for: a Google account, or a username without sign-in. */
export type Identity =
  | { kind: "google"; uid: string; name: string; photo: string }
  | { kind: "name"; name: string; id: string; pin: boolean };

/** An entry of the public username list (`names/{key}`). */
export interface NameEntry {
  key: string;
  name: string;
  pin: boolean;
}

// LINK: which account or username this browser's saved progress belongs to.
// DIRTY: this browser has changes the cloud copy has not confirmed (for example the tab closed mid-save).
// PROFILE: the username this browser uses, so it continues without asking again.
const LINK = "mcu-sync-uid";
const DIRTY = "mcu-sync-dirty";
const PROFILE = "mcu-profile";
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

export const cleanName = (s: string) => s.normalize("NFC").trim().replace(/\s+/g, " ");
export const NAME_RULE = /^[\p{L}\p{N} ._-]{2,20}$/u;
export const PIN_RULE = /^\d{4}$/;

/**
 * Firestore id of a username's progress, `profiles/{id}`. Without a PIN it is the lowercase
 * name. With a PIN it is a SHA-256 hash of name and PIN; the rules forbid listing `profiles`,
 * so the progress can't be found without the PIN.
 */
async function profileId(key: string, pin: string) {
  if (!pin) return key;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`mcu-checklist|${key}|${pin}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

const whoKey = (w: Identity | null) => (!w ? "" : w.kind === "google" ? `g:${w.uid}` : `n:${w.id}`);
const linkOf = (w: Identity) => (w.kind === "google" ? w.uid : `n:${w.id}`);
function readProfile(): Identity | null {
  try {
    const o = JSON.parse(getLs(PROFILE) || "null");
    if (o && typeof o.name === "string" && typeof o.id === "string")
      return { kind: "name", name: o.name, id: o.id, pin: Boolean(o.pin) };
  } catch {
    /* ignore a broken value */
  }
  return null;
}
const saveProfile = (w: Extract<Identity, { kind: "name" }>) =>
  setLs(PROFILE, JSON.stringify({ name: w.name, id: w.id, pin: w.pin }));

/** Cloud document shape: v, S (statuses), off (hidden filters). parseData validates it. */
/** v3: keys are the fixed title ids. v2 documents use old positional ids and are rewritten on attach. */
const DOC_VERSION = 3;
const toDoc = (d: Synced) => ({ v: DOC_VERSION, S: d.progress, off: d.off });
const fromDoc = (o: unknown): Synced => {
  const r = parseData(o as Parameters<typeof parseData>[0]);
  return { progress: r.progress, off: r.off ?? [] };
};
// Writes replace only these fields. Older documents also hold COV (cover links per user);
// covers are shared now, so it is no longer read, but it is left in place instead of deleted.
const FIELDS = ["v", "S", "off", "updatedAt"];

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
 * Keeps progress and filters in Firestore for the current identity:
 * `users/{uid}` for a Google account, `profiles/{id}` for a username. With neither,
 * nothing changes and the app keeps using localStorage only.
 *
 * When an identity is attached in a browser:
 * - no cloud copy yet: this browser's progress becomes the cloud copy;
 * - this browser already belongs to it: the cloud copy wins, unless this browser still has
 *   changes that never reached the cloud;
 * - Google account, first time in this browser: both are merged, the account wins per title;
 * - username, first time in this browser: that username's progress replaces this browser's,
 *   so picking the wrong name never mixes two people's progress.
 */
export function useCloudSync(
  data: Synced,
  ready: boolean,
  apply: (d: Synced) => void,
  toast: (m: string) => void,
) {
  const [who, setWho] = useState<Identity | null>(null);
  const [state, setState] = useState<SyncState>("loading");
  const [loaded, setLoaded] = useState(false);
  const fb = useRef<Fb | null>(null);
  const target = useRef<DocumentReference | null>(null); // cloud doc, set once the first sync is done
  const last = useRef(""); // key of what the cloud doc holds, as far as we know
  const stopSnap = useRef<(() => void) | null>(null);
  const whoRef = useRef(who);
  const dataRef = useRef(data);
  const applyRef = useRef(apply);
  const toastRef = useRef(toast);
  whoRef.current = who;
  dataRef.current = data;
  applyRef.current = apply;
  toastRef.current = toast;

  /** Writes the current state to the cloud doc if it differs from what the doc holds. */
  const flush = useCallback(async () => {
    const f = fb.current;
    const ref = target.current;
    if (!f || !ref) return;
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
      await f.fsMod.setDoc(ref, { ...toDoc(d), updatedAt: f.fsMod.serverTimestamp() }, { mergeFields: FIELDS });
      if (target.current !== ref) return;
      if (keyOf(dataRef.current) === k) {
        setLs(DIRTY, null);
        setState("synced");
      }
    } catch {
      if (target.current !== ref) return;
      last.current = "";
      setState("error");
    }
  }, []);

  // Load Firebase once the page is up, restore this browser's username, and follow the Google account.
  useEffect(() => {
    if (!ready || !firebaseEnabled) return;
    let cancelled = false;
    let stopAuth = () => {};
    loadFirebase()
      .then((f) => {
        if (cancelled) return;
        fb.current = f;
        const saved = readProfile();
        if (saved) setWho(saved);
        stopAuth = f.authMod.onAuthStateChanged(f.auth, (u) => {
          if (u) {
            setLs(PROFILE, null); // a Google account replaces a username in this browser
            setWho({ kind: "google", uid: u.uid, name: u.displayName || u.email || "Signed in", photo: u.photoURL || "" });
          } else setWho((w) => (w?.kind === "google" ? null : w));
        });
        setLoaded(true);
      })
      .catch(() => setState("error"));
    return () => {
      cancelled = true;
      stopAuth();
    };
  }, [ready]);

  // Attach to the cloud doc of the current identity.
  const current = whoKey(who);
  useEffect(() => {
    const f = fb.current;
    const w = whoRef.current;
    if (!loaded || !f || !w) return;
    let stale = false;
    const ref = w.kind === "google" ? f.fsMod.doc(f.db, "users", w.uid) : f.fsMod.doc(f.db, "profiles", w.id);
    const nameRef = w.kind === "name" ? f.fsMod.doc(f.db, "names", w.name.toLowerCase()) : null;
    setState("loading");

    /** The username was deleted (by the admin, or in the Firebase console): stop using it in this browser. */
    const forget = () => {
      stopSnap.current?.();
      stopSnap.current = null;
      target.current = null;
      setLs(PROFILE, null);
      setLs(LINK, null);
      setLs(DIRTY, null);
      setWho(null);
      toastRef.current(`The username “${w.name}” no longer exists. Progress stays in this browser.`);
    };

    /** The progress doc went away while this page is open. Find out whether the username still exists. */
    const dropped = async (n: DocumentReference) => {
      target.current = null; // no saving until this is settled, so a deleted username is not recreated
      try {
        const listed = await f.fsMod.getDoc(n);
        if (stale) return;
        if (!listed.exists()) return forget();
        // Only the progress was deleted: this browser's copy becomes the cloud copy again.
        target.current = ref;
        last.current = "";
        void flush();
      } catch {
        if (!stale) setState("error");
      }
    };

    (async () => {
      try {
        // A deleted username is forgotten here instead of being recreated. This also covers a username
        // with a PIN, whose progress doc the admin can't find and so can't delete.
        if (nameRef) {
          const listed = await f.fsMod.getDoc(nameRef);
          if (stale) return;
          if (!listed.exists()) return forget();
        }
        const snap = await f.fsMod.getDoc(ref);
        if (stale) return;
        const raw = snap.exists() ? snap.data() : null;
        const remote = raw ? fromDoc(raw) : null;
        // An older document (positional ids) is read through the id map; write it back in the new form.
        const outdated = Boolean(raw) && (raw!.v !== DOC_VERSION || hasLegacyKeys(raw!.S));
        const local = dataRef.current;
        const linked = getLs(LINK) === linkOf(w);
        const next: Synced = !remote
          ? local
          : linked
            ? getLs(DIRTY)
              ? local
              : remote
            : w.kind === "google"
              ? { progress: { ...local.progress, ...remote.progress }, off: remote.off }
              : remote;
        const k = keyOf(next);
        if (!remote || outdated || k !== keyOf(remote))
          await f.fsMod.setDoc(ref, { ...toDoc(next), updatedAt: f.fsMod.serverTimestamp() }, { mergeFields: FIELDS });
        if (stale) return;
        last.current = k;
        setLs(LINK, linkOf(w));
        setLs(DIRTY, null);
        applyRef.current(next);
        target.current = ref;
        setState("synced");
        // Changes made on other devices arrive here.
        stopSnap.current = f.fsMod.onSnapshot(
          ref,
          (s) => {
            if (s.metadata.hasPendingWrites) return;
            if (!s.exists()) {
              if (nameRef && target.current === ref) void dropped(nameRef);
              return;
            }
            const d = fromDoc(s.data());
            const dk = keyOf(d);
            if (dk === last.current) return;
            last.current = dk;
            applyRef.current(d);
          },
          () => setState("error"),
        );
      } catch {
        if (!stale) setState("error");
      }
    })();
    return () => {
      stale = true;
      stopSnap.current?.();
      stopSnap.current = null;
      target.current = null;
    };
  }, [current, loaded, flush]);

  // Save local changes to the cloud shortly after they happen.
  useEffect(() => {
    if (!target.current) return;
    if (keyOf(data) === last.current) return;
    setLs(DIRTY, "1");
    setState("saving");
    const t = window.setTimeout(() => void flush(), 500);
    return () => window.clearTimeout(t);
  }, [data.progress, data.off, flush]); // eslint-disable-line react-hooks/exhaustive-deps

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

  /** Signs out or stops using the username, and clears this browser. The cloud copy keeps everything. */
  const leave = useCallback(
    async (quiet = false) => {
      const f = fb.current;
      const w = whoRef.current;
      if (!f || !w) return;
      await flush();
      stopSnap.current?.();
      stopSnap.current = null;
      target.current = null;
      if (w.kind === "google") await f.authMod.signOut(f.auth);
      setLs(PROFILE, null);
      setLs(LINK, null);
      setLs(DIRTY, null);
      setLs("mcu-local-ack", null);
      setWho(null);
      applyRef.current({ progress: {}, off: [] });
      if (!quiet)
        toastRef.current(
          w.kind === "google"
            ? "Signed out. Your progress stays saved in your account."
            : `Stopped using “${w.name}”. Its progress stays saved under that name.`,
        );
    },
    [flush],
  );

  /** The public username list, sorted by name. */
  const listNames = useCallback(async (): Promise<NameEntry[]> => {
    const f = fb.current;
    if (!f) throw new Error("not-ready");
    const snap = await f.fsMod.getDocs(f.fsMod.collection(f.db, "names"));
    return snap.docs
      .map((d) => ({ key: d.id, name: String(d.data().name ?? d.id), pin: Boolean(d.data().pin) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  /** Continues as an existing username. Throws "wrong-pin" when the PIN does not open it. */
  const chooseName = useCallback(async (e: NameEntry, pin: string) => {
    const f = fb.current;
    if (!f) throw new Error("not-ready");
    const id = await profileId(e.key, e.pin ? pin : "");
    if (e.pin && !(await f.fsMod.getDoc(f.fsMod.doc(f.db, "profiles", id))).exists()) throw new Error("wrong-pin");
    if (whoRef.current) {
      await flush();
      stopSnap.current?.();
      stopSnap.current = null;
      target.current = null;
      if (whoRef.current.kind === "google") await f.authMod.signOut(f.auth);
    }
    const w = { kind: "name" as const, name: e.name, id, pin: e.pin };
    saveProfile(w);
    setWho(w);
  }, [flush]);

  /** Creates a username that starts with this browser's progress (or empty when switching). Throws "taken" if the name exists. */
  const createName = useCallback(async (raw: string, pin: string) => {
    const f = fb.current;
    if (!f) throw new Error("not-ready");
    const name = cleanName(raw);
    if (!NAME_RULE.test(name)) throw new Error("bad-name");
    if (pin && !PIN_RULE.test(pin)) throw new Error("bad-pin");
    const key = name.toLowerCase();
    const id = await profileId(key, pin);
    const switching = Boolean(whoRef.current);
    const initial: Synced = switching ? { progress: {}, off: [] } : dataRef.current;
    // One batch, so a name never exists without its progress doc (which is how a PIN is checked).
    const batch = f.fsMod.writeBatch(f.db);
    batch.set(f.fsMod.doc(f.db, "names", key), { name, pin: Boolean(pin), createdAt: f.fsMod.serverTimestamp() });
    batch.set(f.fsMod.doc(f.db, "profiles", id), { ...toDoc(initial), updatedAt: f.fsMod.serverTimestamp() });
    try {
      await batch.commit();
    } catch (e) {
      // The rules only allow creating a name, so an existing one is refused.
      if ((e as { code?: string }).code === "permission-denied") throw new Error("taken");
      throw e;
    }
    if (whoRef.current) {
      await flush();
      stopSnap.current?.();
      stopSnap.current = null;
      target.current = null;
      if (whoRef.current.kind === "google") await f.authMod.signOut(f.auth);
      applyRef.current(initial);
    }
    const w = { kind: "name" as const, name, id, pin: Boolean(pin) };
    saveProfile(w);
    setWho(w);
  }, [flush]);

  return { enabled: firebaseEnabled, loaded, who, state, signIn, leave, listNames, chooseName, createName };
}
