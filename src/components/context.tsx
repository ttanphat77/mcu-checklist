"use client";
import { createContext, useContext } from "react";
import type { Title } from "@/lib/catalog";
import type { Progress, StatusCode } from "@/lib/progress";

export interface ChecklistApi {
  progress: Progress;
  images: Record<string, string>;
  /** The admin username is in use: it can change covers for everyone. */
  admin: boolean;
  status: (t: Title) => StatusCode | "";
  note: (t: Title) => string;
  imageFor: (t: Title) => string | undefined;
  toggleWatched: (t: Title) => void;
  openMenu: (t: Title, anchor: HTMLElement) => void;
  openEpisodes: (t: Title) => void;
  /** Shows the poster large with a side pane of details (IMDb rating, plot, cast). */
  openDetails: (t: Title) => void;
}

export const ChecklistContext = createContext<ChecklistApi | null>(null);

export function useChecklist() {
  const api = useContext(ChecklistContext);
  if (!api) throw new Error("useChecklist must be used inside <Checklist>");
  return api;
}
