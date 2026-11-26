"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BY_ID, EPISODES, TITLES, category, studio, type Title } from "@/lib/catalog";
import { isOn, matchesQuery } from "@/lib/filters";
import { deleteImage, loadImages, matchTitle, putImage, shrinkImage } from "@/lib/images";
import {
  DEFAULT_UI, exportCode, importCode, loadAll, saveCovers, saveProgress, saveUi, statusOf, watchedEpisodes,
  withEpisodes, withNote, withStatus, type Covers, type Progress, type StatusCode, type UiState,
} from "@/lib/progress";
import AccountBox from "./AccountBox";
import { ChecklistContext, type ChecklistApi } from "./context";
import { CoverUrlsDialog, ResetDialog, TransferDialog } from "./Dialogs";
import EpisodeDrawer from "./EpisodeDrawer";
import PhaseView from "./PhaseView";
import ScrollButtons from "./ScrollButtons";
import StatsHeader from "./StatsHeader";
import StatusMenu from "./StatusMenu";
import TimelineView from "./TimelineView";
import Toolbar from "./Toolbar";
import { useCloudSync, type Synced } from "./useCloudSync";

type Dialog = null | "urls" | "transfer" | "reset";

export default function Checklist() {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<Progress>({});
  const [covers, setCovers] = useState<Covers>({});
  const [images, setImages] = useState<Record<string, string>>({});
  const [ui, setUiState] = useState<UiState>(DEFAULT_UI);
  const [menu, setMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const [episodesFor, setEpisodesFor] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);
  const pickFor = useRef<string | null>(null);
  const pickInput = useRef<HTMLInputElement>(null);

  // Everything lives in this browser, so load after mount to avoid hydration mismatches.
  useEffect(() => {
    const s = loadAll();
    setProgress(s.progress);
    setCovers(s.covers);
    setUiState(s.ui);
    setReady(true);
    loadImages().then(setImages).catch(() => {});
  }, []);

  useEffect(() => { if (ready) saveProgress(progress); }, [progress, ready]);
  useEffect(() => { if (ready) saveCovers(covers); }, [covers, ready]);
  useEffect(() => { if (ready) saveUi(ui); }, [ui, ready]);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(""), 4200);
  }, []);
  const setUi = useCallback((u: Partial<UiState>) => setUiState((prev) => ({ ...prev, ...u })), []);

  const applySynced = useCallback((d: Synced) => {
    setProgress(d.progress);
    setCovers(d.covers);
    setUi({ off: d.off });
  }, [setUi]);
  const sync = useCloudSync({ progress, covers, off: ui.off }, ready, applySynced, toast);

  const api: ChecklistApi = useMemo(() => ({
    progress, covers, images,
    status: (t: Title) => statusOf(progress, t),
    note: (t: Title) => progress[t.id]?.n ?? "",
    imageFor: (t: Title) => images[t.id] ?? covers[t.id],
    toggleWatched: (t: Title) => setProgress((p) => withStatus(p, t.id, statusOf(p, t) === "d" ? "" : "d")),
    openMenu: (t: Title, anchor: HTMLElement) =>
      setMenu((m) => (m && m.id === t.id ? null : { id: t.id, anchor })),
    openEpisodes: (t: Title) => { if (EPISODES[t.title]) setEpisodesFor(t.id); },
  }), [progress, covers, images]);

  const setImage = async (id: string, file: File) => {
    try {
      const data = await shrinkImage(file);
      setImages((m) => ({ ...m, [id]: data }));
      await putImage(id, data).catch(() => toast("This browser blocked saving; the image will be lost on reload."));
      return true;
    } catch {
      return false;
    }
  };
  const addImages = async (files: File[]) => {
    let ok = 0;
    const miss: string[] = [];
    for (const f of files) {
      const t = matchTitle(f.name);
      if (t && (await setImage(t.id, f))) ok++;
      else miss.push(f.name);
    }
    toast(`Attached ${ok}/${files.length} images.${miss.length ? ` No title match: ${miss.slice(0, 4).join(", ")}${miss.length > 4 ? "…" : ""} (attach one with the ••• button).` : ""}`);
  };

  // Type and studio filters shape the stats; status and search only hide cards.
  const pool = TITLES.filter((t) => isOn(ui.off, "t", category(t)) && isOn(ui.off, "s", studio(t)[1]));
  const q = ui.query.trim().toLowerCase();
  const visible = (t: Title) => matchesQuery(t, q) && isOn(ui.off, "w", statusOf(progress, t) || "n");
  const shownCount = pool.filter(visible).length;

  const menuTitle = menu ? BY_ID[menu.id] : null;
  const epTitle = episodesFor ? BY_ID[episodesFor] : null;

  return (
    <ChecklistContext.Provider value={api}>
      <StatsHeader
        pool={pool}
        progress={progress}
        account={
          sync.enabled && ready ? (
            <AccountBox
              loaded={sync.loaded}
              account={sync.account}
              state={sync.state}
              onSignIn={sync.signIn}
              onSignOut={sync.signOut}
            />
          ) : null
        }
      />
      <Toolbar
        ui={ui}
        setUi={setUi}
        progress={progress}
        shownCount={shownCount}
        onAddImages={addImages}
        onCoverUrls={() => setDialog("urls")}
        onTransfer={() => setDialog("transfer")}
        onReset={() => setDialog("reset")}
      />
      <main className="pad">
        <div className={`wrap${ui.view === "phase" && ui.layout === "list" ? " lst" : ""}`} id="out">
          {!ready ? null : ui.view === "timeline" ? <TimelineView titles={pool} visible={visible} /> : <PhaseView titles={pool} visible={visible} layout={ui.layout} />}
        </div>
      </main>
      <footer className="pad">
        <div className="wrap">
          Use the button under each title to mark it watched, and the ••• button for Watching (with an episode or timestamp
          note), Skipped, or a cover image. Skipped titles do not count toward progress. Progress is saved in this browser;
          sign in with Google to keep it in your account and use it on other devices. Images added from your computer stay in
          this browser only. Export / import under Filters still works without an account. Release dates are US dates;
          upcoming dates may change. Poster links load from TMDB&apos;s image server: this product uses the TMDB API but is not
          endorsed or certified by TMDB.
        </div>
      </footer>
      <ScrollButtons />

      {menuTitle && menu && (
        <StatusMenu
          title={menuTitle}
          anchor={menu.anchor}
          status={statusOf(progress, menuTitle)}
          note={progress[menuTitle.id]?.n ?? ""}
          coverUrl={covers[menuTitle.id] ?? ""}
          hasImage={Boolean(images[menuTitle.id])}
          onStatus={(s: StatusCode | "") => setProgress((p) => withStatus(p, menuTitle.id, s))}
          onNote={(n) => setProgress((p) => withNote(p, menuTitle.id, n))}
          onCoverUrl={(url) => setCovers((c) => { const next = { ...c }; if (url) next[menuTitle.id] = url; else delete next[menuTitle.id]; return next; })}
          onPickImage={() => { pickFor.current = menuTitle.id; pickInput.current?.click(); }}
          onRemoveImage={() => {
            const id = menuTitle.id;
            setImages((m) => { const n = { ...m }; delete n[id]; return n; });
            setCovers((c) => { const n = { ...c }; delete n[id]; return n; });
            deleteImage(id).catch(() => {});
          }}
          onClose={() => setMenu(null)}
        />
      )}
      <input
        ref={pickInput}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f && pickFor.current && !(await setImage(pickFor.current, f))) toast("Could not read this image.");
          setMenu(null);
        }}
      />

      {epTitle && (
        <EpisodeDrawer
          title={epTitle}
          watched={watchedEpisodes(progress, epTitle)}
          onChange={(list) => setProgress((p) => withEpisodes(p, epTitle.id, list))}
          onClose={() => setEpisodesFor(null)}
        />
      )}

      {dialog === "urls" && (
        <CoverUrlsDialog
          covers={covers}
          onApply={(next) => setCovers((c) => ({ ...c, ...next }))}
          onClearAll={() => setCovers({})}
          onClose={() => setDialog(null)}
          toast={toast}
        />
      )}
      {dialog === "transfer" && (
        <TransferDialog
          code={exportCode(progress, covers, ui.off)}
          onClose={() => setDialog(null)}
          toast={toast}
          onImport={(code, merge) => {
            try {
              const r = importCode(code);
              setProgress((p) => (merge ? { ...p, ...r.progress } : r.progress));
              if (r.covers) setCovers((c) => (merge ? { ...c, ...r.covers } : r.covers!));
              if (r.off && !merge) setUi({ off: r.off });
              setDialog(null);
              toast(`Imported progress for ${Object.keys(r.progress).length} titles.`);
            } catch {
              toast("That code could not be read. Paste the full code.");
            }
          }}
        />
      )}
      {dialog === "reset" && (
        <ResetDialog onConfirm={() => { setProgress({}); setDialog(null); }} onClose={() => setDialog(null)} />
      )}
      <div className={`toast${toastMsg ? " on" : ""}`} role="status">{toastMsg}</div>
    </ChecklistContext.Provider>
  );
}
