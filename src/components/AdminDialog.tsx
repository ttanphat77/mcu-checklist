"use client";
import { useCallback, useEffect, useState } from "react";
import { isAdminName } from "@/lib/admin";
import { loadFirebase } from "@/lib/firebase";
import { Modal } from "./Dialogs";

interface Row {
  key: string;
  name: string;
  pin: boolean;
  created: Date | null;
  /** Titles marked watched, or null when the progress can't be read (PIN) or is missing. */
  watched: number | null;
  updated: Date | null;
}

const day = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "unknown date";
const toDate = (v: unknown) =>
  v && typeof (v as { toDate?: unknown }).toDate === "function" ? (v as { toDate: () => Date }).toDate() : null;

/** The admin's list of usernames, with a delete button for each. */
export default function AdminDialog({ onClose, toast }: { onClose: () => void; toast: (m: string) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const f = await loadFirebase();
      const snap = await f.fsMod.getDocs(f.fsMod.collection(f.db, "names"));
      const list = await Promise.all(
        snap.docs.map(async (d): Promise<Row> => {
          const data = d.data();
          const pin = Boolean(data.pin);
          const row: Row = { key: d.id, name: String(data.name ?? d.id), pin, created: toDate(data.createdAt), watched: null, updated: null };
          // Without a PIN the progress doc id is the lowercase name, so its numbers can be shown.
          if (!pin) {
            const p = await f.fsMod.getDoc(f.fsMod.doc(f.db, "profiles", d.id));
            if (p.exists()) {
              const s = (p.data().S ?? {}) as Record<string, { s?: string }>;
              row.watched = Object.values(s).filter((x) => x?.s === "d").length;
              row.updated = toDate(p.data().updatedAt);
            }
          }
          return row;
        }),
      );
      setRows(list.sort((a, b) => a.name.localeCompare(b.name)));
    } catch {
      setError("Could not load usernames. Check your connection and try again.");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (r: Row) => {
    setBusy(true);
    try {
      const f = await loadFirebase();
      const batch = f.fsMod.writeBatch(f.db);
      batch.delete(f.fsMod.doc(f.db, "names", r.key));
      // A PIN username's progress doc id is a hash of name and PIN, which the admin doesn't know.
      if (!r.pin) batch.delete(f.fsMod.doc(f.db, "profiles", r.key));
      await batch.commit();
      setRows((list) => (list ?? []).filter((x) => x.key !== r.key));
      toast(`Deleted “${r.name}”.`);
    } catch {
      toast(`Could not delete “${r.name}”. Please try again.`);
    } finally {
      setConfirm(null);
      setBusy(false);
    }
  };

  return (
    <Modal label="Manage users" onClose={onClose}>
      <div className="pf adm">
        <strong>Manage users{rows && rows.length ? ` (${rows.length})` : ""}</strong>
        <p className="m">
          Deleting a username removes it from the list and deletes its progress. For a username with a PIN, only the name is
          deleted: its progress can&apos;t be found without the PIN.
        </p>
        {error && <p className="perr">{error}</p>}
        {rows === null ? (
          <p className="uemp">Loading…</p>
        ) : !rows.length ? (
          !error && <p className="uemp">No usernames yet.</p>
        ) : (
          <ul className="adml">
            {rows.map((r) => {
              const self = isAdminName(r.key);
              return (
                <li key={r.key}>
                  <div className="admr">
                    <div className="admn">
                      <b>
                        {r.name}
                        {r.pin && <span className="lock">PIN</span>}
                        {self && <span className="lock">Admin</span>}
                      </b>
                      <span className="m">
                        Created {day(r.created)}
                        {r.pin ? " · progress locked by PIN" : r.watched === null ? " · no progress saved" : ` · ${r.watched} watched · updated ${day(r.updated)}`}
                      </span>
                    </div>
                    {!self && confirm !== r.key && (
                      <button type="button" className="admd" disabled={busy} onClick={() => setConfirm(r.key)}>
                        Delete
                      </button>
                    )}
                  </div>
                  {confirm === r.key && (
                    <div className="admc">
                      <span>
                        Delete “{r.name}”{r.pin ? "" : " and its progress"}? This can&apos;t be undone.
                      </span>
                      <div>
                        <button type="button" className="y" disabled={busy} onClick={() => void remove(r)}>
                          Delete
                        </button>
                        <button type="button" disabled={busy} onClick={() => setConfirm(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <button type="button" className="lbtn" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
