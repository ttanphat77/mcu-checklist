"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BY_ID, EPISODES, GROUPS, TIMELINE, TITLES, category, eraOf, studio, type Title } from "@/lib/catalog";
import { cleanOff, isOn, matchesQuery } from "@/lib/filters";
import { isAdminName } from "@/lib/admin";
import { loadImages } from "@/lib/images";
import {
  DEFAULT_UI, SEED_COVERS, coverFor, loadAll, saveProgress, saveUi, statusOf, tally, watchedEpisodes,
  withEpisodes, withStatus, type Progress, type StatusCode, type UiState,
} from "@/lib/progress";
import AccountBox from "./AccountBox";
import AdminDialog from "./AdminDialog";
import { ChecklistContext, type ChecklistApi } from "./context";
import Outline, { type OutlineItem } from "./Outline";
import PhaseView from "./PhaseView";
import TitleDetails, { type DetailsMode } from "./TitleDetails";
import ProfileDialog from "./ProfileDialog";
import ScrollButtons from "./ScrollButtons";
import StatsHeader from "./StatsHeader";
import StatusMenu from "./StatusMenu";
import TimelineView from "./TimelineView";
import Toolbar from "./Toolbar";
import { useCloudSync, type Synced } from "./useCloudSync";
import { useSitePosters } from "./useSitePosters";

type Dialog = null | "profile" | "admin";

const OUTLINE_GROUP: Record<string, string> = {
  nf: "Netflix",
  tv: "Legacy TV",
  fox: "Fox",
  sony: "Sony",
  nl: "New Line",
};
const LOCAL_ACK = "mcu-local-ack";

export default function Checklist() {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<Progress>({});
  const [images, setImages] = useState<Record<string, string>>({});
  const [ui, setUiState] = useState<UiState>(DEFAULT_UI);
  const [menu, setMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const [detailsFor, setDetailsFor] = useState<{ id: string; mode: DetailsMode } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  // Everything lives in this browser, so load after mount to avoid hydration mismatches.
  useEffect(() => {
    const s = loadAll();
    setProgress(s.progress);
    setUiState({ ...s.ui, off: cleanOff(s.ui.off) });
    setReady(true);
    loadImages().then(setImages).catch(() => {});
  }, []);

  useEffect(() => { if (ready) saveProgress(progress); }, [progress, ready]);
  useEffect(() => { if (ready) saveUi(ui); }, [ui, ready]);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(""), 4200);
  }, []);
  const setUi = useCallback((u: Partial<UiState>) => setUiState((prev) => ({ ...prev, ...u })), []);

  const applySynced = useCallback((d: Synced) => {
    setProgress(d.progress);
    setUi({ off: cleanOff(d.off) });
  }, [setUi]);
  const sync = useCloudSync({ progress, off: ui.off }, ready, applySynced, toast);
  const { posters, setPoster } = useSitePosters(ready);
  const admin = sync.who?.kind === "name" && isAdminName(sync.who.name);

  // Progress changes made by the user (not loads or cloud updates). After one, a guest who has not
  // chosen "Keep in this browser" yet is offered to save online. The check runs in an effect, so the
  // state updater below stays free of side effects.
  const userChanged = useRef(false);
  const updateProgress = useCallback((fn: (p: Progress) => Progress) => {
    userChanged.current = true;
    setProgress(fn);
  }, []);
  useEffect(() => {
    if (!userChanged.current) return;
    userChanged.current = false;
    if (!sync.enabled || sync.who || !Object.keys(progress).length) return;
    try {
      if (!localStorage.getItem(LOCAL_ACK)) setDialog("profile");
    } catch {
      /* storage blocked: don't nag */
    }
  }, [progress, sync.enabled, sync.who]);

  const acknowledgeLocal = useCallback(() => {
    try {
      localStorage.setItem(LOCAL_ACK, "1");
    } catch {
      /* ignore */
    }
    setDialog(null);
  }, []);

  const api: ChecklistApi = useMemo(() => ({
    progress, images, admin,
    status: (t: Title) => statusOf(progress, t),
    note: (t: Title) => progress[t.id]?.n ?? "",
    imageFor: (t: Title) => coverFor(t.id, images, posters),
    toggleWatched: (t: Title) => updateProgress((p) => withStatus(p, t.id, statusOf(p, t) === "d" ? "" : "d")),
    openMenu: (t: Title, anchor: HTMLElement) =>
      setMenu((m) => (m && m.id === t.id ? null : { id: t.id, anchor })),
    openEpisodes: (t: Title) => { if (EPISODES[t.title]) setDetailsFor({ id: t.id, mode: "episodes" }); },
    openDetails: (t: Title) => setDetailsFor({ id: t.id, mode: "full" }),
  }), [progress, images, admin, posters, updateProgress]);

  /** The admin's change to a cover, for everyone. The default poster's own link means "no change". */
  const changeCover = useCallback((id: string, url: string) => {
    const shared = url === (SEED_COVERS[id] ?? "") ? "" : url;
    setPoster(id, shared)
      .then(() => toast(shared ? "Cover changed for everyone." : "Cover set back to the default poster."))
      .catch(() => toast("Could not save the cover. Please try again."));
  }, [setPoster, toast]);

  // Type and studio filters shape the stats; status and search only hide cards.
  const pool = TITLES.filter((t) => isOn(ui.off, "t", category(t)) && isOn(ui.off, "s", studio(t)[1]));
  const q = ui.query.trim().toLowerCase();
  const visible = (t: Title) => matchesQuery(t, q) && isOn(ui.off, "w", statusOf(progress, t) || "n");
  const shown = pool.filter(visible);
  const outlineItems: OutlineItem[] = !ready
    ? []
    : ui.view === "timeline"
      ? [...new Set([...shown].sort((a, b) => a.order - b.order).map((t) => eraOf(t)))].map((ei) => {
          const list = pool.filter((t) => eraOf(t) === ei && !t.upcoming);
          const c = tally(progress, list);
          return {
            id: `era-e${ei}`,
            label: TIMELINE[ei][0],
            title: `${TIMELINE[ei][0]} · ${TIMELINE[ei][1]}`,
            done: c.d,
            total: list.length - c.k,
          };
        })
      : GROUPS.filter((g) => shown.some((t) => t.group === g)).map((g) => {
          const list = pool.filter((t) => t.group === g && !t.upcoming);
          const c = tally(progress, list);
          return {
            id: g.id,
            label: OUTLINE_GROUP[g.id] ?? g.n,
            title: `${g.n} · ${g.d}`,
            done: c.d,
            total: list.length - c.k,
          };
        });

  const menuTitle = menu ? BY_ID[menu.id] : null;
  const detailsTitle = detailsFor ? BY_ID[detailsFor.id] : null;

  return (
    <ChecklistContext.Provider value={api}>
      <StatsHeader
        pool={pool}
        progress={progress}
        account={
          sync.enabled && ready ? (
            <AccountBox
              loaded={sync.loaded}
              who={sync.who}
              state={sync.state}
              listNames={sync.listNames}
              chooseName={sync.chooseName}
              onChosen={(name) => toast(`Saving your progress as “${name}”.`)}
              onGoogle={sync.signIn}
              onUsername={() => setDialog("profile")}
              onLeave={() => void sync.leave()}
              onAdmin={admin ? () => setDialog("admin") : undefined}
            />
          ) : null
        }
      />
      <Toolbar
        ui={ui}
        setUi={setUi}
        progress={progress}
        pool={pool}
      />
      <main className="pad">
        <div className={`wrap${outlineItems.length ? " mwrap" : ""}`}>
          <Outline items={outlineItems} label={ui.view === "timeline" ? "Timeline outline" : "Phase outline"} />
          <div className={ui.view === "phase" && ui.layout === "list" ? "lst" : undefined} id="out">
            {!ready ? null : ui.view === "timeline" ? <TimelineView titles={pool} visible={visible} /> : <PhaseView titles={pool} visible={visible} layout={ui.layout} />}
          </div>
        </div>
      </main>
      <footer className="pad">
        <div className="wrap">
          Use the button under each title to mark it watched, and the ••• button for Watching or Skipped.
          Skipped titles do not count toward progress. Progress is saved in this browser;
          sign in with Google or use a username to keep it online and use it on other devices. Images added from your
          computer stay in this browser only. Release dates are US dates;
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
          coverUrl={admin ? posters[menuTitle.id] ?? SEED_COVERS[menuTitle.id] ?? "" : undefined}
          onStatus={(s: StatusCode | "") => updateProgress((p) => withStatus(p, menuTitle.id, s))}
          onCoverUrl={admin ? (url) => changeCover(menuTitle.id, url) : undefined}
          episodes={
            EPISODES[menuTitle.title]
              ? { seen: watchedEpisodes(progress, menuTitle).length, total: EPISODES[menuTitle.title].length }
              : undefined
          }
          onEpisodes={() => {
            setMenu(null);
            setDetailsFor({ id: menuTitle.id, mode: "episodes" });
          }}
          onClose={() => setMenu(null)}
        />
      )}

      {detailsTitle && detailsFor && (
        <TitleDetails
          key={detailsTitle.id}
          title={detailsTitle}
          image={coverFor(detailsTitle.id, images, posters)}
          status={statusOf(progress, detailsTitle)}
          mode={detailsFor.mode}
          watched={watchedEpisodes(progress, detailsTitle)}
          onEpisodes={(list) => updateProgress((p) => withEpisodes(p, detailsTitle.id, list))}
          onClose={() => setDetailsFor(null)}
        />
      )}

      {dialog === "profile" && (
        <ProfileDialog
          listNames={sync.listNames}
          chooseName={sync.chooseName}
          createName={sync.createName}
          onGoogle={sync.signIn}
          onDone={(name) => {
            setDialog(null);
            toast(`Saving your progress as “${name}”.`);
          }}
          onUseLocal={acknowledgeLocal}
          onClose={acknowledgeLocal}
        />
      )}
      {dialog === "admin" && admin && <AdminDialog onClose={() => setDialog(null)} toast={toast} />}
      <div className={`toast${toastMsg ? " on" : ""}`} role="status">{toastMsg}</div>
    </ChecklistContext.Provider>
  );
}
