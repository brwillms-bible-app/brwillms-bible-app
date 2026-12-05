"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { chipVerseFromHash, sceneForVerse, type ChapterScene } from "@/lib/resumeChapter";

/**
 * "View the scene: <title>" under the chapter title. The scene is the one that contains the
 * verse the reader landed on (#vN), or the chapter's first verse when there is no #vN. When no
 * built scene covers that verse the chip is hidden. The slot keeps its height while the page
 * reads the hash, so nothing under it jumps and the verse scroll stays put.
 */
export function ChapterSceneChip({ scenes }: { scenes: ChapterScene[] }) {
  const pathname = usePathname();
  const [verse, setVerse] = useState<number | null>(null);

  useEffect(() => {
    const read = () => setVerse(chipVerseFromHash(window.location.hash));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname]);

  if (scenes.length === 0) return null;
  const scene = verse === null ? undefined : sceneForVerse(scenes, verse);
  return (
    <div className="scene-chip-slot" data-testid="scene-chip-slot">
      {scene ? (
        <Link
          href={`/scene/${scene.id}`}
          className="scene-chip"
          data-testid="scene-chip"
          data-scene-id={scene.id}
          aria-label={`View the scene: ${scene.title}`}
        >
          <svg className="scene-chip-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              fill="currentColor"
              d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9zm2.5-.5a.5.5 0 0 0-.5.5v6.3l3.2-3.2a1 1 0 0 1 1.4 0l3.9 3.9 1.8-1.8a1 1 0 0 1 1.4 0L21 16.7V7.5a.5.5 0 0 0-.5-.5h-15zM8 10a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
            />
          </svg>
          <span>View the scene: {scene.title}</span>
        </Link>
      ) : null}
    </div>
  );
}
