"use client";
import { useEffect, useRef, useState } from "react";
import type { Identity, NameEntry, SyncState } from "./useCloudSync";

const stateText = (state: SyncState, who: Identity) =>
  ({
    loading: "Syncing…",
    saving: "Saving…",
    synced: who.kind === "google" ? "Saved to your account" : "Saved under this username",
    error: "Not synced. Changes are kept in this browser.",
  })[state];

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function AccountBox({
  loaded,
  who,
  state,
  listNames,
  chooseName,
  onChosen,
  onGoogle,
  onUsername,
  onLeave,
  onAdmin,
}: {
  loaded: boolean;
  who: Identity | null;
  state: SyncState;
  listNames: () => Promise<NameEntry[]>;
  chooseName: (e: NameEntry, pin: string) => Promise<void>;
  onChosen: (name: string) => void;
  onGoogle: () => void;
  onUsername: () => void;
  onLeave: () => void;
  /** Set only for the admin username: opens the username list. */
  onAdmin?: () => void;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [names, setNames] = useState<NameEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [pinFor, setPinFor] = useState<NameEntry | null>(null);
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState("");
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setDropOpen(false);
    setPhotoFailed(false);
    setPinFor(null);
    setPin("");
    setPinErr("");
    setQuery("");
  }, [who]);

  useEffect(() => {
    if (!dropOpen || !loaded) return;
    listNames()
      .then(setNames)
      .catch(() => setNames([]));
  }, [dropOpen, loaded, listNames]);

  useEffect(() => {
    if (!open && !dropOpen) return;
    const onDown = (e: MouseEvent) => {
      if (open && !wrapRef.current?.contains(e.target as Node)) setOpen(false);
      if (dropOpen && !dropRef.current?.contains(e.target as Node)) setDropOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setDropOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, dropOpen]);

  const pick = async (e: NameEntry, p: string) => {
    setBusy(true);
    setPinErr("");
    try {
      await chooseName(e, p);
      setDropOpen(false);
      setPinFor(null);
      setPin("");
      onChosen(e.name);
    } catch (err) {
      setPinErr((err as Error).message === "wrong-pin" ? "Wrong PIN." : "Could not load username.");
    } finally {
      setBusy(false);
    }
  };

  if (!who) {
    const q = query.trim().toLowerCase();
    const filtered = (names ?? []).filter((n) => !q || n.name.toLowerCase().includes(q));
    return (
      <div className="acct">
        <div className="abtns">
          <button className="gbtn" onClick={onGoogle} disabled={!loaded || busy} aria-label="Sign in with Google">
            <GoogleMark />
            {/* Phones show the short label. */}
            <span className="lw">Sign in with Google</span>
            <span className="ls">Sign in</span>
          </button>
          <div className="udrop" ref={dropRef}>
            <button
              type="button"
              className="nbtn utg"
              aria-expanded={dropOpen}
              aria-haspopup="listbox"
              aria-label="Use a username"
              disabled={!loaded || busy}
              onClick={() => {
                setDropOpen((o) => !o);
                setPinFor(null);
                setPin("");
                setPinErr("");
              }}
            >
              <span className="lw">Use a username</span>
              <span className="ls">Username</span>
              <i className="achv" aria-hidden="true" />
            </button>
            {dropOpen && (
              <div className="umenu" role="dialog" aria-label="Choose a username">
                <input
                  type="search"
                  className="usrch"
                  placeholder="Search username…"
                  aria-label="Search username"
                  value={query}
                  autoFocus
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPinFor(null);
                    setPinErr("");
                  }}
                />
                <div className="ulist" role="listbox" aria-label="Usernames">
                  {names === null ? (
                    <p className="uemp">Loading…</p>
                  ) : !filtered.length ? (
                    <p className="uemp">{names.length ? "No matching username." : "No usernames yet."}</p>
                  ) : (
                    filtered.map((n) => (
                      <button
                        key={n.key}
                        type="button"
                        role="option"
                        aria-selected={pinFor?.key === n.key}
                        className="uitem"
                        disabled={busy}
                        onClick={() => {
                          setPinErr("");
                          if (n.pin) {
                            setPinFor((cur) => (cur?.key === n.key ? null : n));
                            setPin("");
                          } else {
                            void pick(n, "");
                          }
                        }}
                      >
                        <span>{n.name}</span>
                        {n.pin && <span className="lock">PIN</span>}
                      </button>
                    ))
                  )}
                </div>
                {pinFor && (
                  <form
                    className="upin"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void pick(pinFor, pin);
                    }}
                  >
                    <label htmlFor="drop-pin">PIN for {pinFor.name}</label>
                    <div>
                      <input
                        id="drop-pin"
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={4}
                        placeholder="••••"
                        value={pin}
                        autoFocus
                        onChange={(e) => {
                          setPin(e.target.value.replace(/\D/g, ""));
                          setPinErr("");
                        }}
                      />
                      <button type="submit" disabled={busy || pin.length !== 4}>
                        Continue
                      </button>
                    </div>
                    {pinErr && <p className="perr">{pinErr}</p>}
                  </form>
                )}
                <div className="asep" />
                <button
                  type="button"
                  className="unew"
                  onClick={() => {
                    setDropOpen(false);
                    onUsername();
                  }}
                >
                  + New username
                </button>
              </div>
            )}
          </div>
        </div>
        <span className="acs">Save your progress online and pick it up on any device.</span>
      </div>
    );
  }

  const photo = who.kind === "google" && who.photo && !photoFailed ? who.photo : "";
  return (
    <div className="acctw" ref={wrapRef}>
      <button type="button" className="acct on" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        {photo ? (
          // Google profile photos are small external images; next/image adds nothing in a static export.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="av" src={photo} alt="" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
        ) : (
          <span className="av" aria-hidden="true">
            {who.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="who">
          <b>
            {who.name}
            {who.kind === "name" && who.pin && <span className="lock">PIN</span>}
          </b>
          <span className={state === "error" ? "err" : ""} role="status">
            {stateText(state, who)}
          </span>
        </div>
        <i className="achv" aria-hidden="true" />
      </button>

      {open && (
        <div className="amenu" role="menu" aria-label="Account actions">
          {onAdmin && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onAdmin();
                }}
              >
                Manage users
              </button>
              <div className="asep" />
            </>
          )}
          {who.kind === "name" ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onUsername();
                }}
              >
                Switch username
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onGoogle();
                }}
              >
                Sign in with Google
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onGoogle();
                }}
              >
                Switch Google account
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onUsername();
                }}
              >
                Use a username
              </button>
            </>
          )}
          <div className="asep" />
          <button
            type="button"
            role="menuitem"
            className="out"
            onClick={() => {
              setOpen(false);
              onLeave();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
