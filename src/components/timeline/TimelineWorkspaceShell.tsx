"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { artSrcSet } from "@/lib/artSrcSet";

export interface TimelineEraMeta {
  id: string;
  order: number;
  label: string;
  caption?: string;
  bookCount: number;
  sceneCount: number;
  hasHere?: boolean;
  featuredArt: {
    id: string;
    title: string;
    reference: string;
    bookName: string;
    thumbnail: string;
  }[];
  historyNotes: {
    bookName: string;
    title: string;
    summary: string;
    source: string;
  }[];
  maps: {
    id: string;
    bookName: string;
    title: string;
  }[];
}

export function TimelineWorkspaceShell({
  eras,
  panels,
  initialEraId,
  embedded = false,
}: {
  eras: TimelineEraMeta[];
  panels: ReactNode[];
  initialEraId?: string;
  embedded?: boolean;
}) {
  const defaultId =
    initialEraId ??
    eras.find((e) => e.hasHere)?.id ??
    eras.find((e) => e.sceneCount > 0)?.id ??
    eras[0]?.id ??
    "";

  const [activeId, setActiveId] = useState<string>(defaultId);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  const activeIdx = Math.max(
    0,
    eras.findIndex((e) => e.id === activeId),
  );
  const activeEra = eras[activeIdx] ?? eras[0];

  const selectEra = (id: string) => {
    setActiveId(id);
    setMobileRailOpen(false);
  };

  const stepEra = (dir: -1 | 1) => {
    if (eras.length === 0) return;
    const next = (activeIdx + dir + eras.length) % eras.length;
    setActiveId(eras[next].id);
  };

  return (
    <div
      className={"ws-shell ws-timeline" + (embedded ? " is-embedded" : "")}
      data-testid="timeline-workspace"
    >
      <div className="ws-mobile-picker-bar">
        <button
          type="button"
          className="ws-mobile-picker-btn"
          aria-expanded={mobileRailOpen}
          onClick={() => setMobileRailOpen((v) => !v)}
          data-testid="timeline-mobile-picker-toggle"
        >
          <span>
            <strong>
              {activeEra ? String(activeEra.order) + ". " + activeEra.label : "Choose an era"}
            </strong>
            {activeEra ? (
              <span className="ws-mobile-picker-sub">
                {" "}· {activeEra.bookCount} book{activeEra.bookCount === 1 ? "" : "s"}
              </span>
            ) : null}
          </span>
          <span aria-hidden="true">{mobileRailOpen ? "Close ▲" : "All eras ▾"}</span>
        </button>
      </div>

      <div className="ws-grid ws-grid-2col">
        <aside
          className={"ws-rail ws-timeline-rail" + (mobileRailOpen ? " is-mobile-open" : "")}
          aria-label="Bible timeline eras"
          data-testid="timeline-era-rail"
        >
          <p className="ws-rail-heading">Story Eras ({eras.length})</p>
          <ol className="ws-era-list">
            {eras.map((era) => {
              const isActive = era.id === activeEra?.id;
              return (
                <li key={era.id}>
                  <button
                    type="button"
                    className={"ws-era-btn" + (isActive ? " is-active" : "")}
                    aria-current={isActive ? "true" : undefined}
                    data-testid={"timeline-rail-era-" + era.id}
                    onClick={() => selectEra(era.id)}
                  >
                    <span className="ws-era-num" aria-hidden="true">
                      {era.order}
                    </span>
                    <span className="ws-era-btn-text">
                      <span className="ws-rail-item-title">{era.label}</span>
                      <span className="ws-rail-item-sub">
                        {era.bookCount} book{era.bookCount === 1 ? "" : "s"} · {era.sceneCount} scene
                        {era.sceneCount === 1 ? "" : "s"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <section
          className="ws-stage ws-timeline-stage"
          aria-label="Selected Bible era"
          data-testid="timeline-live-stage"
        >
          {activeEra ? (
            <>
              <div className="ws-stage-bar">
                <div className="ws-stage-heading">
                  <span className="ws-badge">
                    Era {activeEra.order} of {eras.length}
                  </span>
                  <h2 className="ws-stage-title">{activeEra.label}</h2>
                </div>
                <div className="ws-stage-actions ws-timeline-desktop-step">
                  <button
                    type="button"
                    className="ws-step-btn"
                    onClick={() => stepEra(-1)}
                    aria-label="Previous era"
                    data-testid="timeline-prev-era"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    className="ws-step-btn"
                    onClick={() => stepEra(1)}
                    aria-label="Next era"
                    data-testid="timeline-next-era"
                  >
                    Next →
                  </button>
                </div>
              </div>

              {activeEra.caption ? <p className="ws-era-caption">{activeEra.caption}</p> : null}

              {activeEra.featuredArt.length > 0 ? (
                <div className="ws-era-art-strip" data-testid="timeline-era-art">
                  {activeEra.featuredArt.map((art) => (
                    <Link
                      key={art.id}
                      href={"/scene/" + art.id + "?from=timeline"}
                      className="ws-era-art-card"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art.thumbnail}
                        srcSet={artSrcSet(art.thumbnail)}
                        sizes="(max-width: 760px) 46vw, 240px"
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="ws-era-art-meta">
                        <strong>{art.title}</strong>
                        <span>
                          {art.bookName} · {art.reference}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}

              <div className="ws-era-books-wrap" data-testid="timeline-era-books">
                <h3 className="ws-subhead">
                  Books &amp; Scenes in {activeEra.label}
                </h3>
                <ol className="bible-timeline ws-timeline-active-list">
                  {panels[activeIdx]}
                </ol>
              </div>

              {activeEra.maps.length > 0 || activeEra.historyNotes.length > 0 ? (
                <div className="ws-era-context-grid">
                  {activeEra.maps.length > 0 ? (
                    <div className="ws-context-card" data-testid="timeline-era-maps">
                      <h3 className="ws-subhead">Maps for This Era</h3>
                      <ul className="ws-context-links">
                        {(() => {
                          const multiBook = new Set(activeEra.maps.map((m) => m.bookName)).size > 1;
                          return activeEra.maps.map((m) => (
                            <li key={m.id}>
                              <Link
                                href={"/maps?map=" + encodeURIComponent(m.id) + "&from=timeline"}
                                className="ws-context-link"
                              >
                                {multiBook ? <strong>{m.bookName}</strong> : null}
                                <span>{m.title} →</span>
                              </Link>
                            </li>
                          ));
                        })()}
                      </ul>
                    </div>
                  ) : null}

                  {activeEra.historyNotes.length > 0 ? (
                    <div className="ws-context-card" data-testid="timeline-era-history">
                      <h3 className="ws-subhead">In History</h3>
                      <ul className="ws-history-list">
                        {activeEra.historyNotes.map((h, idx) => (
                          <li key={idx}>
                            <p className="ws-history-title">
                              <strong>{h.title}</strong>{" "}
                              <span className="ws-history-book">({h.bookName})</span>
                            </p>
                            <p className="ws-history-body">{h.summary}</p>
                            <p className="ws-history-source">{h.source}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
