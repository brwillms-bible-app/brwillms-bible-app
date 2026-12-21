"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import { detectCrisis } from "@/lib/feelingFinder/crisis";
import { respondToFeelingInput } from "@/lib/feelingFinder/match";
import type { FeelingPassage, FeelingState } from "@/lib/feelingFinder/states";
import type { SceneBridge } from "@/lib/feelingFinder/types";
import {
  FEATURED_SUBJECT_CHIPS,
  FEATURED_SUBJECT_GROUPS,
  type ResolvedTopicDetail,
  type TopicSummary,
} from "@/lib/topics/types";

export type FeelingStateView = FeelingState & { bridge: SceneBridge };

const TONE_ORDER: Array<{ tone: FeelingState["tone"]; heading: string }> = [
  { tone: "heavy", heading: "When it's heavy" },
  { tone: "searching", heading: "When you're searching or waiting" },
  { tone: "bright", heading: "When your heart is glad" },
];

/** Collapsed-by-default accordion card shared by the mood groups and the featured subject groups. */
function AccordionGroup({
  id,
  heading,
  preview,
  open,
  onToggle,
  children,
}: {
  id: string;
  heading: string;
  preview: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = "ff-acc-panel-" + id;
  return (
    <section className={"ff-acc" + (open ? " is-open" : "")} data-testid={"ff-acc-" + id}>
      <h2 className="ff-acc-heading" id={"ff-group-" + id}>
        <button
          type="button"
          className="ff-acc-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          data-testid={"ff-acc-toggle-" + id}
        >
          <span className="ff-acc-text">
            <span className="ff-acc-title">{heading}</span>
            {!open && preview ? <span className="ff-acc-preview">{preview}</span> : null}
          </span>
          <span className="ff-acc-chevron" aria-hidden="true">
            ▾
          </span>
        </button>
      </h2>
      <div id={panelId} className="ff-acc-panel" hidden={!open} role="region" aria-labelledby={"ff-group-" + id}>
        {children}
      </div>
    </section>
  );
}

function previewOf(labels: string[]): string {
  const short = labels.slice(0, 3).map((l) => l.split(",")[0].trim());
  return short.join(", ") + (labels.length > 3 ? "…" : "");
}

function PassageBlock({ passage }: { passage: FeelingPassage }) {
  return (
    <figure className="ff-passage" data-testid="ff-passage" data-reference={passage.reference}>
      <p className="ff-leadin">{passage.leadIn}</p>
      <blockquote className="ff-quote">
        {passage.verses.map((v) => (
          <span key={v.verse} className="ff-verse">
            <sup className="ff-verse-num">{v.verse}</sup>
            {v.text}{" "}
          </span>
        ))}
      </blockquote>
      <figcaption className="ff-ref">
        {passage.reference} · Berean Standard Bible
      </figcaption>
    </figure>
  );
}

function SceneListenLink({ bridge, label }: { bridge: SceneBridge; label?: string }) {
  return (
    <Link href={bridge.href} className="ff-scene" data-testid="ff-listen-scene" data-scene-id={bridge.sceneId}>
      {bridge.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bridge.image}
          srcSet={artSrcSet(bridge.image)}
          sizes="(max-width: 640px) 120px, 160px"
          alt={"Illustration: " + bridge.title}
          loading="lazy"
          decoding="async"
        />
      ) : null}
      <span className="ff-scene-text">
        <span className="ff-scene-cta">{label ?? "▶ Listen to this scene"}</span>
        <strong>{bridge.title}</strong>
        <span className="ff-scene-passage">{bridge.passage}</span>
      </span>
    </Link>
  );
}

function StateCard({ state, onBack }: { state: FeelingStateView; onBack?: () => void }) {
  return (
    <article className={"ff-card ff-tone-" + state.tone} data-testid="ff-state-card" data-state-id={state.id} aria-labelledby={"ff-card-" + state.id}>
      <h2 id={"ff-card-" + state.id} className="ff-card-title">
        {state.label}
      </h2>
      {state.passages.map((p) => (
        <PassageBlock key={p.reference} passage={p} />
      ))}
      <p className="ff-reflection" data-testid="ff-reflection">
        {state.reflection}
      </p>
      <SceneListenLink bridge={state.bridge} />
      {onBack ? (
        <button type="button" className="ff-back" onClick={onBack} data-testid="ff-back">
          ← Choose another feeling
        </button>
      ) : null}
    </article>
  );
}

export function CrisisNote({ passages, bridge }: { passages: FeelingPassage[]; bridge?: SceneBridge }) {
  return (
    <section className="ff-crisis" role="alert" aria-labelledby="ff-crisis-title" data-testid="ff-crisis-note">
      <h2 id="ff-crisis-title" className="ff-crisis-title">
        You don&apos;t have to carry this alone
      </h2>
      <p className="ff-crisis-lead">
        If you are thinking about ending your life, hurting yourself, or you are in danger, please reach out to a real
        person right now. Your life matters, and there are people who want to listen.
      </p>
      <div className="ff-crisis-actions">
        <a href="tel:988" className="ff-crisis-call ff-crisis-988" data-testid="ff-crisis-988">
          <strong>Call or text 988</strong>
          <span>US Suicide &amp; Crisis Lifeline · 24/7</span>
        </a>
        <a href="tel:911" className="ff-crisis-call ff-crisis-911" data-testid="ff-crisis-911">
          <strong>Call 911</strong>
          <span>US Emergency · if you are in immediate danger</span>
        </a>
      </div>
      <p className="ff-crisis-outside">
        Outside the US, call your local emergency number. If you can, also reach out to someone you trust, or go to where
        other people are.
      </p>
      <div className="ff-crisis-scripture">
        {passages.map((p) => (
          <PassageBlock key={p.reference} passage={p} />
        ))}
      </div>
      {bridge ? <SceneListenLink bridge={bridge} label="▶ Listen: Jesus wept with those who grieved" /> : null}
    </section>
  );
}

export function FeelingFinder({
  states,
  crisisPassages,
  crisisBridge,
}: {
  states: FeelingStateView[];
  crisisPassages: FeelingPassage[];
  crisisBridge?: SceneBridge;
}) {
  const [text, setText] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // One unified search drives both feelings and Bible subjects.
  const [subjectHits, setSubjectHits] = useState<TopicSummary[]>([]);
  const [subjectSearching, setSubjectSearching] = useState(false);
  const [activeTopic, setActiveTopic] = useState<ResolvedTopicDetail | null>(null);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [tab, setTab] = useState<"feelings" | "subjects">("feelings");
  // Accordion cards: collapsed by default; a manual tap wins until the selection or typed words change.
  const [groupOverrides, setGroupOverrides] = useState<Record<string, boolean>>({});
  const topicPanelRef = useRef<HTMLDivElement>(null);

  // Crisis check runs FIRST on the unified search box, live, before feelings or subjects.
  const crisis = useMemo(() => detectCrisis(text).crisis, [text]);

  const loadTopic = useCallback((slug: string) => {
    setLoadingTopic(true);
    fetch("/api/topics/" + encodeURIComponent(slug) + "?maxRefs=24")
      .then((r) => (r.ok ? (r.json() as Promise<ResolvedTopicDetail>) : null))
      .then((data) => {
        setActiveTopic(data);
        setLoadingTopic(false);
        if (data) {
          window.setTimeout(() => {
            topicPanelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }, 30);
        }
      })
      .catch(() => setLoadingTopic(false));
  }, []);

  // Deep links: /on-your-mind?feeling=grief or /on-your-mind?topic=forgiveness
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("feeling");
    if (id && states.some((s) => s.id === id)) setSelectedId(id);
    const topicSlug = params.get("topic");
    if (topicSlug) {
      setTab("subjects");
      loadTopic(topicSlug);
    }
  }, [states, loadTopic]);

  // Live Bible-subject suggestions under the unified box (strictly skipped if a crisis phrase is detected)
  useEffect(() => {
    if (crisis) {
      setSubjectHits([]);
      setActiveTopic(null);
      setSubjectSearching(false);
      return;
    }
    const q = text.trim();
    if (q.length < 2) {
      setSubjectHits([]);
      setSubjectSearching(false);
      return;
    }
    const controller = new AbortController();
    setSubjectSearching(true);
    const t = window.setTimeout(() => {
      fetch("/api/topics?q=" + encodeURIComponent(q) + "&limit=8", { signal: controller.signal })
        .then((r) => (r.ok ? (r.json() as Promise<{ topics: TopicSummary[] }>) : null))
        .then((data) => {
          if (!controller.signal.aborted) {
            setSubjectHits(data?.topics ?? []);
            setSubjectSearching(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSubjectSearching(false);
        });
    }, 160);
    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [text, crisis]);

  const byId = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const typed = text.trim();
  const response = typed ? respondToFeelingInput(typed) : null;
  const selected = selectedId ? byId.get(selectedId) : undefined;
  const showCrisis = crisis || response?.kind === "crisis";

  useEffect(() => {
    if (showCrisis || selected) resultRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [showCrisis, selected]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSelectedId(null);
    resultRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const reset = () => {
    setSelectedId(null);
    setActiveTopic(null);
    setText("");
    setSubjectHits([]);
  };

  // Tapping any preset pill clears the stale typed query and its hits, so the search box never disagrees with the selection.
  const clearTypedSearch = () => {
    setText("");
    setSubjectHits([]);
    setSubjectSearching(false);
  };

  const chooseFeeling = (id: string) => {
    clearTypedSearch();
    setActiveTopic(null);
    setSelectedId(id);
  };

  const chooseSubject = (slug: string) => {
    clearTypedSearch();
    setSelectedId(null);
    setTab("subjects");
    loadTopic(slug);
  };

  const showTypedResults = !showCrisis && !selected && !activeTopic && !loadingTopic && typed.length > 0;

  useEffect(() => {
    setGroupOverrides({});
  }, [selectedId, typed, activeTopic?.slug]);

  const autoOpenTones = new Set<string>();
  if (selected) autoOpenTones.add(selected.tone);
  if (showTypedResults && response?.kind === "matches") {
    for (const m of response.matches) autoOpenTones.add(m.state.tone);
  }
  const isGroupOpen = (key: string, auto: boolean) =>
    Object.prototype.hasOwnProperty.call(groupOverrides, key) ? groupOverrides[key] : auto;
  const toggleGroup = (key: string, auto: boolean) =>
    setGroupOverrides((prev) => ({
      ...prev,
      [key]: !(Object.prototype.hasOwnProperty.call(prev, key) ? prev[key] : auto),
    }));

  return (
    <div className="ff ff-b2-split" data-testid="feeling-finder">
      <form className="ff-form" onSubmit={submit} role="search" aria-label="What's on your mind today?">
        <label htmlFor="ff-input" className="ff-label">
          Tell us what&apos;s on your mind, or search any Bible subject.
        </label>
        <div className="ff-input-row">
          <input
            id="ff-input"
            type="search"
            className="ff-input"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSelectedId(null);
              setActiveTopic(null);
            }}
            placeholder="Tell us what's on your mind, or search any Bible subject…"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="ff-input"
          />
          <button type="submit" className="hub-btn primary ff-submit" data-testid="ff-submit">
            Find verses
          </button>
        </div>
      </form>

      <div ref={resultRef} className="ff-results" aria-live="polite">
        {!showCrisis && !selected && !loadingTopic && !activeTopic && !showTypedResults && states[0] ? (
          <div className="ff-b2-default-preview" data-testid="ff-b2-default-preview">
            <p className="ff-b2-preview-kicker">Select any feeling or subject on the left — or start here</p>
            <StateCard state={states[0]} />
          </div>
        ) : null}

        {showCrisis ? <CrisisNote passages={crisisPassages} bridge={crisisBridge} /> : null}

        {!showCrisis && selected ? <StateCard state={selected} onBack={reset} /> : null}

        {!showCrisis && !selected && (loadingTopic || activeTopic) ? (
          <div className="ff-subjects ff-topic-result" data-testid="ff-subjects">
            {loadingTopic ? <p className="ff-subjects-intro">Loading verses…</p> : null}
        {!loadingTopic && activeTopic ? (
          <div ref={topicPanelRef} className="ff-topic-panel" data-testid="ff-topic-panel" data-topic-slug={activeTopic.slug}>
            <div className="ff-topic-panel-head">
              <h3 className="ff-topic-panel-title">{activeTopic.title}</h3>
              <button
                type="button"
                className="ff-topic-panel-close"
                onClick={() => setActiveTopic(null)}
                data-testid="ff-topic-close"
              >
                Close
              </button>
            </div>
            <p className="topic-summary">
              {activeTopic.refCount} mapped Scripture {activeTopic.refCount === 1 ? "reference" : "references"}
              {" · "}
              {activeTopic.openBookRefCount} in open Emmaus books
              {" · "}
              {activeTopic.comingSoonRefCount} in coming-soon books
            </p>
    
            {activeTopic.topLayer ? (
              <div className="topic-start-here" data-testid="ff-topic-start-here">
                <h4 className="topic-start-here-title">{activeTopic.topLayer.title}</h4>
                <p className="topic-start-here-intro">{activeTopic.topLayer.intro}</p>
                <ul className="topic-verse-list">
                  {activeTopic.topLayer.refs.map((v) => (
                    <li
                      key={"start-" + v.label}
                      className={"topic-verse-card " + (v.isOpenBook ? "is-open-book" : "is-coming-soon")}
                    >
                      <div className="topic-verse-head">
                        <Link href={v.href} className="topic-verse-ref">
                          {v.label}
                        </Link>
                        <span className={"topic-book-badge " + (v.isOpenBook ? "is-open" : "is-soon")}>
                          {v.isOpenBook ? "Open in Emmaus" : "Coming soon · BSB text"}
                        </span>
                      </div>
                      {v.text ? <p className="topic-verse-text">{v.text}</p> : null}
                      {v.contextNote ? (
                        <p className="topic-context-note" data-testid="ff-context-note">
                          {v.contextNote}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
    
            {activeTopic.seeAlso.length > 0 ? (
              <ul className="topic-chips" aria-label="Related subjects">
                {activeTopic.seeAlso.slice(0, 6).map((rel) => (
                  <li key={rel.slug}>
                    <button
                      type="button"
                      className="topic-chip"
                      onClick={() => chooseSubject(rel.slug)}
                      data-testid={"ff-topic-seealso-" + rel.slug}
                    >
                      See also: {rel.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
    
            <div className="topic-subtopics">
              {activeTopic.subtopics.slice(0, 4).map((st, idx) => (
                <div key={st.label + "-" + idx} className="topic-subtopic">
                  <h4 className="topic-subtopic-title">{st.label}</h4>
                  <ul className="topic-verse-list">
                    {st.refs.slice(0, 4).map((v) => (
                      <li
                        key={v.bookSlug + "-" + v.label + "-" + idx}
                        className={"topic-verse-card " + (v.isOpenBook ? "is-open-book" : "is-coming-soon")}
                      >
                        <div className="topic-verse-head">
                          <Link href={v.href} className="topic-verse-ref">
                            {v.label}
                          </Link>
                          <span className={"topic-book-badge " + (v.isOpenBook ? "is-open" : "is-soon")}>
                            {v.isOpenBook ? "Open in Emmaus" : "Coming soon · BSB text"}
                          </span>
                        </div>
                        {v.text ? <p className="topic-verse-text">{v.text}</p> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
    
            <div className="ff-topic-panel-actions">
              <Link
                href={"/topics/" + activeTopic.slug}
                className="ff-topic-full-link"
                data-testid="ff-topic-view-all"
              >
                View all {activeTopic.refCount} references for {activeTopic.title} →
              </Link>
            </div>
          </div>
        ) : null}
    
          </div>
        ) : null}

        {showTypedResults ? (
          <div className="ff-combined" data-testid="ff-combined-results">
            {response?.kind === "matches" ? (
              <div className="ff-match-list" data-testid="ff-matches">
                <p className="ff-results-heading">Here is what might meet you where you are:</p>
                {response.matches.map((m) => {
                  const view = byId.get(m.state.id);
                  return view ? <StateCard key={m.state.id} state={view} /> : null;
                })}
              </div>
            ) : null}

            {response?.kind === "none" && !subjectSearching && subjectHits.length === 0 ? (
              <div className="ff-none" data-testid="ff-none">
                <p className="ff-results-heading">
                  We couldn&apos;t match those words to a feeling or subject yet. You can choose a feeling below, or sit
                  with one of these:
                </p>
                <div className="ff-match-list">
                  {response.suggestions.map((s) => {
                    const view = byId.get(s.id);
                    return view ? <StateCard key={s.id} state={view} /> : null;
                  })}
                </div>
              </div>
            ) : null}

            {subjectSearching ? (
              <p className="ff-subjects-intro ff-subject-loading" role="status" data-testid="ff-subject-loading">
                <span className="ff-loading-dot" aria-hidden="true" />
                Searching subjects…
              </p>
            ) : null}

            {!subjectSearching && subjectHits.length > 0 ? (
              <div className="ff-subject-matches" data-testid="ff-subject-matches">
                <p className="ff-results-heading ff-subject-matches-heading">Matching Bible subjects</p>
                <ul className="ff-subject-results" data-testid="ff-subject-results">
                  {subjectHits.map((t) => (
                    <li key={t.slug}>
                      <button
                        type="button"
                        className="ff-subject-hit"
                        onClick={() => chooseSubject(t.slug)}
                        data-testid={"ff-subject-hit-" + t.slug}
                      >
                        <span className="ff-subject-hit-title">{t.title}</span>
                        <span className="ff-subject-hit-meta">
                          {t.refCount} {t.refCount === 1 ? "ref" : "refs"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {!showCrisis ? (
        <div className="ff-browse" data-testid="ff-browse">
          <div className="ff-tabs" role="tablist" aria-label="Browse feelings or subjects">
            <button
              type="button"
              role="tab"
              id="ff-tab-feelings"
              aria-selected={tab === "feelings"}
              aria-controls="ff-tabpanel-feelings"
              className={"ff-tab" + (tab === "feelings" ? " is-active" : "")}
              onClick={() => setTab("feelings")}
              data-testid="ff-tab-feelings"
            >
              Feelings
            </button>
            <button
              type="button"
              role="tab"
              id="ff-tab-subjects"
              aria-selected={tab === "subjects"}
              aria-controls="ff-tabpanel-subjects"
              className={"ff-tab" + (tab === "subjects" ? " is-active" : "")}
              onClick={() => setTab("subjects")}
              data-testid="ff-tab-subjects"
            >
              Subjects
            </button>
          </div>

          {tab === "feelings" ? (
            <div
              className="ff-groups"
              role="tabpanel"
              id="ff-tabpanel-feelings"
              aria-labelledby="ff-tab-feelings"
              data-testid="ff-groups"
            >
              {TONE_ORDER.map(({ tone, heading }) => {
                const groupStates = states.filter((s) => s.tone === tone);
                const auto = autoOpenTones.has(tone);
                const open = isGroupOpen("tone-" + tone, auto);
                return (
                  <AccordionGroup
                    key={tone}
                    id={tone}
                    heading={heading}
                    preview={previewOf(groupStates.map((s) => s.label))}
                    open={open}
                    onToggle={() => toggleGroup("tone-" + tone, auto)}
                  >
                    <ul className="ff-chips">
                      {groupStates.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            className={"ff-chip ff-chip-" + tone + (selectedId === s.id ? " is-active" : "")}
                            aria-pressed={selectedId === s.id}
                            onClick={() => chooseFeeling(s.id)}
                            data-testid={"ff-chip-" + s.id}
                          >
                            {s.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </AccordionGroup>
                );
              })}
            </div>
          ) : (
            <section
              className="ff-subjects"
              role="tabpanel"
              id="ff-tabpanel-subjects"
              aria-labelledby="ff-tab-subjects"
              data-testid="ff-subjects-tab"
            >
              <p className="ff-subjects-intro">
                Type any of 5,000+ Bible subjects in the search box above, or start with one of these.
              </p>
              <div className="ff-groups ff-subject-groups" data-testid="ff-subject-chips">
                {FEATURED_SUBJECT_GROUPS.map((group) => {
                  const chips = group.slugs
                    .map((slug) => FEATURED_SUBJECT_CHIPS.find((c) => c.slug === slug))
                    .filter((c): c is (typeof FEATURED_SUBJECT_CHIPS)[number] => Boolean(c));
                  const key = "subject-" + group.id;
                  const auto = Boolean(activeTopic && group.slugs.includes(activeTopic.slug));
                  const open = isGroupOpen(key, auto);
                  return (
                    <AccordionGroup
                      key={group.id}
                      id={key}
                      heading={group.heading}
                      preview={previewOf(chips.map((c) => c.label))}
                      open={open}
                      onToggle={() => toggleGroup(key, auto)}
                    >
                      <ul className="topic-chips" aria-label={group.heading}>
                        {chips.map((chip) => (
                          <li key={chip.slug}>
                            <button
                              type="button"
                              className={"topic-chip" + (activeTopic?.slug === chip.slug ? " is-active" : "")}
                              aria-pressed={activeTopic?.slug === chip.slug}
                              onClick={() => chooseSubject(chip.slug)}
                              data-testid={"ff-subject-chip-" + chip.slug}
                            >
                              {chip.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </AccordionGroup>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : null}

      <aside className="ff-support" data-testid="ff-support-note">
        <p className="ff-support-copy">
          If you are in crisis or thinking about suicide, free, confidential help is available 24/7.
        </p>
        <div className="ff-crisis-strip" role="group" aria-label="Crisis support contacts">
          <a href="tel:988" className="ff-crisis-pill" data-testid="ff-support-988">
            Call or text 988 (US Lifeline)
          </a>
          <a href="tel:911" className="ff-crisis-pill" data-testid="ff-support-911">
            Call 911 (Immediate danger)
          </a>
        </div>
      </aside>
    </div>
  );
}
