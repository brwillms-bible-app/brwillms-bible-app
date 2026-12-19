"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import { respondToFeelingInput } from "@/lib/feelingFinder/match";
import type { FeelingPassage, FeelingState } from "@/lib/feelingFinder/states";
import type { SceneBridge } from "@/lib/feelingFinder/types";

export type FeelingStateView = FeelingState & { bridge: SceneBridge };

const TONE_ORDER: Array<{ tone: FeelingState["tone"]; heading: string }> = [
  { tone: "heavy", heading: "When it's heavy" },
  { tone: "searching", heading: "When you're searching or waiting" },
  { tone: "bright", heading: "When your heart is glad" },
];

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
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Deep link: /on-your-mind?feeling=grief opens that state. Read on the client so the page stays static.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("feeling");
    if (id && states.some((s) => s.id === id)) setSelectedId(id);
  }, [states]);

  const byId = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const response = submitted === null ? null : respondToFeelingInput(submitted);
  const selected = selectedId ? byId.get(selectedId) : undefined;

  useEffect(() => {
    if (response || selected) resultRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [response, selected]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSelectedId(null);
    setSubmitted(text);
  };

  const reset = () => {
    setSelectedId(null);
    setSubmitted(null);
    setText("");
  };

  const showCrisis = response?.kind === "crisis";

  return (
    <div className="ff" data-testid="feeling-finder">
      <form className="ff-form" onSubmit={submit} role="search" aria-label="What's on your mind today?">
        <label htmlFor="ff-input" className="ff-label">
          Tell us in your own words, or choose a feeling below.
        </label>
        <div className="ff-input-row">
          <input
            id="ff-input"
            type="text"
            className="ff-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="For example: I'm worn out, or I feel alone"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="ff-input"
          />
          <button type="submit" className="hub-btn primary ff-submit" data-testid="ff-submit">
            Find a passage
          </button>
        </div>
      </form>

      <div ref={resultRef} className="ff-results" aria-live="polite">
        {showCrisis ? <CrisisNote passages={crisisPassages} bridge={crisisBridge} /> : null}

        {!showCrisis && response?.kind === "matches" ? (
          <div className="ff-match-list" data-testid="ff-matches">
            <p className="ff-results-heading">Here is what might meet you where you are:</p>
            {response.matches.map((m) => {
              const view = byId.get(m.state.id);
              return view ? <StateCard key={m.state.id} state={view} /> : null;
            })}
            <button type="button" className="ff-back" onClick={reset} data-testid="ff-back">
              ← Choose another feeling
            </button>
          </div>
        ) : null}

        {!showCrisis && response?.kind === "none" ? (
          <div className="ff-none" data-testid="ff-none">
            <p className="ff-results-heading">
              We couldn&apos;t match those words to a feeling yet. You can choose one below, or simply sit with one of
              these:
            </p>
            <div className="ff-match-list">
              {response.suggestions.map((s) => {
                const view = byId.get(s.id);
                return view ? <StateCard key={s.id} state={view} /> : null;
              })}
            </div>
          </div>
        ) : null}

        {!showCrisis && selected ? <StateCard state={selected} onBack={reset} /> : null}
      </div>

      {!showCrisis && !selected && (!response || response.kind === "empty") ? (
        <div className="ff-groups" data-testid="ff-groups">
          {TONE_ORDER.map(({ tone, heading }) => (
            <section key={tone} className="ff-group" aria-labelledby={"ff-group-" + tone}>
              <h2 id={"ff-group-" + tone} className="ff-group-title">
                {heading}
              </h2>
              <ul className="ff-chips">
                {states
                  .filter((s) => s.tone === tone)
                  .map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        className={"ff-chip ff-chip-" + tone}
                        onClick={() => {
                          setSubmitted(null);
                          setSelectedId(s.id);
                        }}
                        data-testid={"ff-chip-" + s.id}
                      >
                        {s.label}
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      <aside className="ff-support" data-testid="ff-support-note">
        <p>
          If you are in crisis or thinking about suicide, you can call or text{" "}
          <a href="tel:988" data-testid="ff-support-988">
            988
          </a>{" "}
          (US Suicide &amp; Crisis Lifeline). If you are in immediate danger, call{" "}
          <a href="tel:911" data-testid="ff-support-911">
            911
          </a>
          .
        </p>
      </aside>
    </div>
  );
}
