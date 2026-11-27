"use client";
import { useEffect, useRef, useState } from "react";
import { Modal } from "./Dialogs";
import { NAME_RULE, PIN_RULE, cleanName, type NameEntry } from "./useCloudSync";

const ERRORS: Record<string, string> = {
  "bad-name": "Use 2 to 20 letters, numbers, spaces, dots, dashes or underscores.",
  "bad-pin": "A PIN is 4 digits.",
  taken: "This username is taken. Pick it from the dropdown above.",
  "wrong-pin": "Wrong PIN.",
};
const errorText = (e: unknown) => ERRORS[(e as Error).message] ?? "Could not reach the server. Check your connection and try again.";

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

/** Compact dialog to save progress with an existing/new username, Google account, or local browser storage. */
export default function ProfileDialog({
  listNames,
  chooseName,
  createName,
  onGoogle,
  onDone,
  onUseLocal,
  onClose,
}: {
  listNames: () => Promise<NameEntry[]>;
  chooseName: (e: NameEntry, pin: string) => Promise<void>;
  createName: (name: string, pin: string) => Promise<void>;
  onGoogle: () => void;
  onDone: (name: string) => void;
  onUseLocal: () => void;
  onClose: () => void;
}) {
  const [names, setNames] = useState<NameEntry[] | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<NameEntry | null>(null);
  const [pin, setPin] = useState("");
  const [pickError, setPickError] = useState("");
  const [newName, setNewName] = useState("");
  const [usePin, setUsePin] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [newError, setNewError] = useState("");
  const [busy, setBusy] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listNames()
      .then(setNames)
      .catch(() => setNames([]));
  }, [listNames]);

  useEffect(() => {
    if (!dropOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!dropRef.current?.contains(e.target as Node)) setDropOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [dropOpen]);

  const choose = async (e: NameEntry, p: string) => {
    setBusy(true);
    setPickError("");
    try {
      await chooseName(e, p);
      onDone(e.name);
    } catch (err) {
      setPickError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    const name = cleanName(newName);
    const pinToUse = usePin ? newPin : "";
    setNewError("");
    if (!NAME_RULE.test(name)) return setNewError(ERRORS["bad-name"]);
    if (usePin && !PIN_RULE.test(pinToUse)) return setNewError(ERRORS["bad-pin"]);
    if (names?.some((n) => n.key === name.toLowerCase())) return setNewError(ERRORS.taken);
    setBusy(true);
    try {
      await createName(name, pinToUse);
      onDone(name);
    } catch (err) {
      setNewError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const filtered = (names ?? []).filter((n) => !query.trim() || n.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Modal label="Save your progress" onClose={onClose}>
      <div className="pf">
        <strong>Save your progress</strong>

        <div className="pdropw" ref={dropRef}>
          <button
            type="button"
            className="pdtg"
            aria-expanded={dropOpen}
            aria-haspopup="listbox"
            disabled={busy || (names !== null && names.length === 0)}
            onClick={() => setDropOpen((o) => !o)}
          >
            <span>
              {picked
                ? picked.name
                : names === null
                  ? "Loading usernames…"
                  : names.length
                    ? "Choose an existing username…"
                    : "No existing usernames"}
            </span>
            {picked?.pin && <span className="lock">PIN</span>}
            <i className="achv" aria-hidden="true" />
          </button>

          {dropOpen && names && names.length > 0 && (
            <div className="pdmenu">
              <input
                type="search"
                className="usrch"
                placeholder="Search username…"
                aria-label="Search username"
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="ulist" role="listbox" aria-label="Usernames">
                {!filtered.length ? (
                  <p className="uemp">No matching username.</p>
                ) : (
                  filtered.map((n) => (
                    <button
                      key={n.key}
                      type="button"
                      role="option"
                      aria-selected={picked?.key === n.key}
                      className="uitem"
                      disabled={busy}
                      onClick={() => {
                        setPickError("");
                        setDropOpen(false);
                        if (n.pin) {
                          setPicked(n);
                          setPin("");
                        } else {
                          setPicked(n);
                          void choose(n, "");
                        }
                      }}
                    >
                      <span>{n.name}</span>
                      {n.pin && <span className="lock">PIN</span>}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {picked?.pin && (
          <form
            className="upin"
            onSubmit={(e) => {
              e.preventDefault();
              void choose(picked, pin);
            }}
          >
            <label htmlFor="pin-in">PIN for {picked.name}</label>
            <div>
              <input
                id="pin-in"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="••••"
                value={pin}
                autoFocus
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              />
              <button type="submit" disabled={busy || pin.length !== 4}>
                Continue
              </button>
            </div>
          </form>
        )}
        {pickError && <p className="perr">{pickError}</p>}

        <form
          className="pnew"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <div className="pinrow">
            <input
              id="name-in"
              type="text"
              autoComplete="off"
              maxLength={20}
              placeholder="Or create a new username…"
              aria-label="New username"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button className="y" type="submit" disabled={busy || !newName.trim() || (usePin && newPin.length !== 4)}>
              Create
            </button>
          </div>

          <div>
            {!usePin ? (
              <button type="button" className="plin" onClick={() => setUsePin(true)}>
                Create PIN
              </button>
            ) : (
              <button
                type="button"
                className="plin"
                onClick={() => {
                  setUsePin(false);
                  setNewPin("");
                  setNewError("");
                }}
              >
                Cancel PIN
              </button>
            )}
          </div>

          {usePin && (
            <div className="ppin">
              <input
                id="newpin-in"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                placeholder="4-digit PIN"
                aria-label="4-digit PIN"
                value={newPin}
                autoFocus
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              />
              <span className="m">A forgotten PIN can&apos;t be reset.</span>
            </div>
          )}
          {newError && <p className="perr">{newError}</p>}
        </form>

        <button
          type="button"
          className="gbtn pfg"
          disabled={busy}
          onClick={() => {
            onClose();
            onGoogle();
          }}
        >
          <GoogleMark />
          Sign in with Google
        </button>

        <div className="ploc">
          <p className="m">
            <b>Local storage only:</b> stays on this browser only and will be lost if you clear site data or use incognito.
          </p>
          <button type="button" className="lbtn" onClick={onUseLocal}>
            Keep in this browser
          </button>
        </div>
      </div>
    </Modal>
  );
}
