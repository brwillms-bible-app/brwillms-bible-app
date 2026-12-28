"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import type { InlineSceneHeading } from "@/lib/inlineSceneHeadings";
import { chipVerseFromHash } from "@/lib/resumeChapter";

export interface ChapterSideRailsData {
  slug: string;
  bookName: string;
  chapter: number;
  lastChapter: number;
  baseHref: string;
  fromSuffix: string;
  hasAudio: boolean;
  textOnly?: boolean;
  hasBookHub: boolean;
  hasQuiz?: boolean;
  synopsis?: string;
  scenes: InlineSceneHeading[];
}

export function ChapterFocusToggle() {
  const [focused, setFocused] = useState(false);

  const toggle = () => {
    setFocused((prev) => {
      const next = !prev;
      const root = document.querySelector<HTMLElement>(".chapter-page");
      if (root) {
        if (next) root.setAttribute("data-focus-mode", "true");
        else root.removeAttribute("data-focus-mode");
      }
      return next;
    });
  };

  return (
    <button
      type="button"
      className={"b2-focus-toggle" + (focused ? " is-focused" : "")}
      data-testid="chapter-focus-toggle"
      aria-pressed={focused}
      onClick={toggle}
    >
      {focused ? "Show sidebars" : "Focus view"}
    </button>
  );
}

export function ChapterLeftRail({ data }: { data: ChapterSideRailsData }) {
  const chapters = Array.from({ length: data.lastChapter }, (_, i) => i + 1);

  return (
    <aside className="b2-chapter-left-rail" aria-label="Chapters and scenes" data-testid="chapter-left-rail">
      <div className="b2-rail-card">
        <div className="b2-rail-head">
          <h2 className="b2-rail-title">Chapters</h2>
          <span className="b2-rail-meta">
            {data.bookName} · {data.chapter} of {data.lastChapter}
          </span>
        </div>
        <nav aria-label={`${data.bookName} chapters`} className="b2-chapter-grid">
          {chapters.map((ch) => {
            const current = ch === data.chapter;
            return (
              <Link
                key={ch}
                href={`${data.baseHref}/${ch}${data.fromSuffix}`}
                className={"b2-chapter-pill" + (current ? " is-current" : "")}
                aria-current={current ? "page" : undefined}
              >
                {ch}
              </Link>
            );
          })}
        </nav>
      </div>

      {data.scenes.length > 0 ? (
        <div className="b2-rail-card">
          <div className="b2-rail-head">
            <h2 className="b2-rail-title">In this chapter</h2>
            <span className="b2-rail-meta">{data.scenes.length} {data.scenes.length === 1 ? "scene" : "scenes"}</span>
          </div>
          <ol className="b2-scene-outline">
            {data.scenes.map((scene) => (
              <li key={scene.id}>
                <a href={`#v${scene.beforeVerse}`} className="b2-scene-jump">
                  <span className="b2-scene-jump-title">{scene.title}</span>
                  <span className="b2-scene-jump-ref">{scene.rangeLabel}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </aside>
  );
}

export function ChapterRightRail({ data }: { data: ChapterSideRailsData }) {
  const [selectedId, setSelectedId] = useState<string | null>(data.scenes[0]?.id ?? null);
  const [manualPick, setManualPick] = useState(false);

  useEffect(() => {
    setSelectedId(data.scenes[0]?.id ?? null);
    setManualPick(false);
  }, [data.slug, data.chapter, data.scenes]);

  useEffect(() => {
    if (data.scenes.length <= 1 || manualPick) return;
    const pickForVerse = (verse: number) => {
      const match = data.scenes.find((s) => verse >= s.from && verse <= s.to);
      if (match) setSelectedId(match.id);
    };
    const onHash = () => pickForVerse(chipVerseFromHash(window.location.hash));
    onHash();
    const timer = window.setInterval(() => {
      const active = document.querySelector<HTMLElement>(".speech-verse-active[id]");
      const m = active?.id.match(/^v(\d+)$/);
      if (m) pickForVerse(Number(m[1]));
    }, 900);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.clearInterval(timer);
    };
  }, [data.scenes, manualPick]);

  const activeScene = data.scenes.find((s) => s.id === selectedId) ?? data.scenes[0] ?? null;
  const heading = data.scenes.length > 0 ? "Pictures & Notes" : "Study & Overview";

  return (
    <aside className="b2-chapter-right-rail" aria-label={heading} data-testid="chapter-right-rail">
      <div className="b2-rail-card">
        <div className="b2-rail-head">
          <h2 className="b2-rail-title">{heading}</h2>
          <span className="b2-rail-badge">
            {data.hasAudio ? "Audio ready" : "Read only"}
          </span>
        </div>
        <p className="b2-rail-status">
          {data.hasAudio
            ? "Use the Listen bar above Scripture to hear this chapter read aloud while you follow along."
            : "Read-only chapter · Audio narration coming soon. Take your time reading at your own pace."}
        </p>
      </div>

      {activeScene ? (
        <div className="b2-rail-card b2-rail-scene" data-testid="chapter-rail-scene">
          {data.scenes.length > 1 ? (
            <div className="b2-rail-scene-tabs" role="tablist" aria-label="Scenes in this chapter">
              {data.scenes.map((scene, idx) => {
                const isSelected = scene.id === activeScene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={"b2-rail-scene-tab" + (isSelected ? " is-active" : "")}
                    onClick={() => {
                      setSelectedId(scene.id);
                      setManualPick(true);
                    }}
                  >
                    {idx + 1}. {scene.title}
                  </button>
                );
              })}
            </div>
          ) : null}

          {activeScene.thumbnail ? (
            <div className="b2-rail-art">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeScene.thumbnail}
                srcSet={artSrcSet(activeScene.thumbnail)}
                sizes="340px"
                alt={`Illustration: ${activeScene.title}`}
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : null}

          <h3 className="b2-rail-scene-title">{activeScene.title}</h3>
          <p className="b2-rail-scene-ref">{activeScene.rangeLabel}</p>
          {activeScene.summary ? <p className="b2-rail-scene-copy">{activeScene.summary}</p> : null}
          {activeScene.whyItMatters ? (
            <div className="b2-rail-note-box">
              <strong className="b2-rail-note-label">Why it matters</strong>
              <p>{activeScene.whyItMatters}</p>
            </div>
          ) : null}
          {activeScene.who && activeScene.who.length > 0 ? (
            <p className="b2-rail-meta-line">
              <strong>People:</strong> {activeScene.who.join(", ")}
            </p>
          ) : null}
          {activeScene.where && activeScene.where.length > 0 ? (
            <p className="b2-rail-meta-line">
              <strong>Places:</strong> {activeScene.where.join(", ")}
            </p>
          ) : null}
          <div className="b2-rail-scene-actions">
            <a href={`#v${activeScene.beforeVerse}`} className="hub-btn secondary b2-rail-btn">
              Jump to verses
            </a>
            <Link href={`/scene/${activeScene.id}`} className="hub-link b2-rail-open-scene">
              Open full scene →
            </Link>
          </div>
        </div>
      ) : null}

      <div className="b2-rail-card">
        <div className="b2-rail-head">
          <h2 className="b2-rail-title">Book at a glance</h2>
        </div>
        {data.synopsis ? <p className="b2-rail-synopsis">{data.synopsis}</p> : null}
        <div className="b2-rail-links">
          {data.hasBookHub ? (
            <Link href={`/book/${data.slug}`} className="b2-rail-link">
              {data.bookName} overview →
            </Link>
          ) : null}
          {data.hasQuiz ? (
            <Link href={`/trivia/${data.slug}`} className="b2-rail-link">
              {data.bookName} quiz →
            </Link>
          ) : null}
          <Link href={`/timeline?book=${data.slug}&view=whole#you-are-here`} className="b2-rail-link">
            See on Timeline →
          </Link>
          <Link href="/maps" className="b2-rail-link">
            Browse Maps →
          </Link>
        </div>
      </div>
    </aside>
  );
}
