"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type StudyTabId = "art" | "map" | "people" | "history" | "quiz";

export const STUDY_SCENE_SELECT_EVENT = "emmaus:study-select-scene";

interface ChapterStudyContextValue {
  activeSceneId: string | null;
  selectScene: (sceneId: string, opts?: { openTab?: StudyTabId; openMobileSheet?: boolean }) => void;
  activeTab: StudyTabId;
  setActiveTab: (tab: StudyTabId) => void;
  focusMode: boolean;
  toggleFocusMode: () => void;
  mobileSheetOpen: boolean;
  openMobileTab: (tab: StudyTabId) => void;
  closeMobileSheet: () => void;
  selectedPersonId: string | null;
  selectPerson: (personId: string | null) => void;
}

const ChapterStudyContext = createContext<ChapterStudyContextValue | null>(null);

export function ChapterStudyProvider({
  initialSceneId,
  initialTab = "art",
  children,
}: {
  initialSceneId: string | null;
  initialTab?: StudyTabId;
  children: ReactNode;
}) {
  const [activeSceneId, setActiveSceneId] = useState<string | null>(initialSceneId);
  const [activeTab, setActiveTab] = useState<StudyTabId>(initialTab);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  useEffect(() => {
    setActiveSceneId(initialSceneId);
    setActiveTab(initialTab);
  }, [initialSceneId, initialTab]);

  useEffect(() => {
    const html = document.documentElement;
    if (focusMode) {
      html.setAttribute("data-reader-focus", "on");
    } else {
      html.removeAttribute("data-reader-focus");
    }
    return () => html.removeAttribute("data-reader-focus");
  }, [focusMode]);

  useEffect(() => {
    const onSceneEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ sceneId?: string }>).detail;
      if (detail?.sceneId) {
        setActiveSceneId(detail.sceneId);
        setActiveTab("art");
      }
    };
    window.addEventListener(STUDY_SCENE_SELECT_EVENT, onSceneEvent);
    return () => window.removeEventListener(STUDY_SCENE_SELECT_EVENT, onSceneEvent);
  }, []);

  const selectScene = useCallback(
    (sceneId: string, opts?: { openTab?: StudyTabId; openMobileSheet?: boolean }) => {
      setActiveSceneId(sceneId);
      if (opts?.openTab) setActiveTab(opts.openTab);
      if (opts?.openMobileSheet) setMobileSheetOpen(true);
    },
    [],
  );

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
  }, []);

  const openMobileTab = useCallback((tab: StudyTabId) => {
    setActiveTab(tab);
    setMobileSheetOpen(true);
  }, []);

  const closeMobileSheet = useCallback(() => {
    setMobileSheetOpen(false);
  }, []);

  const selectPerson = useCallback((personId: string | null) => {
    setSelectedPersonId(personId);
  }, []);

  return (
    <ChapterStudyContext.Provider
      value={{
        activeSceneId,
        selectScene,
        activeTab,
        setActiveTab,
        focusMode,
        toggleFocusMode,
        mobileSheetOpen,
        openMobileTab,
        closeMobileSheet,
        selectedPersonId,
        selectPerson,
      }}
    >
      {children}
    </ChapterStudyContext.Provider>
  );
}

export function useChapterStudy() {
  const ctx = useContext(ChapterStudyContext);
  if (!ctx) {
    throw new Error("useChapterStudy must be used inside ChapterStudyProvider");
  }
  return ctx;
}

/** Same as useChapterStudy, but null outside the chapter study workspace (scene pages, rails). */
export function useChapterStudyOptional(): ChapterStudyContextValue | null {
  return useContext(ChapterStudyContext);
}
