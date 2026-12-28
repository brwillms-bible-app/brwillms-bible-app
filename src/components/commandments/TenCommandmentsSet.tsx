"use client";

import { ExpandMark } from "@/components/ExpandMark";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  COMMANDMENTS,
  LOCKED_BODY,
  LOCKED_TITLE,
  NUMBERING_NOTE,
  PREFACE_REF,
  SINAI_SCENE_HREF,
  SINAI_SCENE_TITLE,
  deuteronomyHref,
  deuteronomyRef,
  exodusHref,
  exodusRef,
  type Commandment,
} from "@/lib/tenCommandmentsUnlock";
import { useCommandmentsUnlock } from "./useCommandmentsUnlock";

/** One typographic tablet card: numeral, short heading, the BSB words, references, and an optional plain-words note. */
function CommandmentCard({ c, text }: { c: Commandment; text: string }) {
  return (
    <li className="cmd-card" id={`commandment-${c.number}`} data-testid={`commandment-${c.number}`} data-state="unlocked">
      <article aria-labelledby={`cmd-title-${c.number}`}>
        <header className="cmd-card-head">
          <span className="cmd-numeral" aria-hidden="true">{c.roman}</span>
          <div className="cmd-card-heading">
            <p className="cmd-card-kicker">Commandment {c.number} of 10</p>
            <h3 id={`cmd-title-${c.number}`} className="cmd-card-title">{c.title}</h3>
          </div>
        </header>
        <blockquote className="cmd-scripture" data-testid={`commandment-text-${c.number}`}>
          <p>{text}</p>
        </blockquote>
        <p className="cmd-refs">
          <Link href={exodusHref(c)} className="cmd-ref-link" data-testid={`commandment-exodus-link-${c.number}`}>
            {exodusRef(c)}
          </Link>
          <span aria-hidden="true"> · </span>
          <Link href={deuteronomyHref(c)} className="cmd-ref-link" data-testid={`commandment-deut-link-${c.number}`}>
            {deuteronomyRef(c)}
          </Link>
        </p>
        <details className="cmd-plain">
          <summary data-testid={`commandment-plain-toggle-${c.number}`}>In plain words<ExpandMark /></summary>
          <p>{c.plain}</p>
          <p className="cmd-fine">Background note in the app’s own words, not Scripture.</p>
        </details>
      </article>
    </li>
  );
}

function LockedCard({ c }: { c: Commandment }) {
  return (
    <li className="cmd-card is-locked" data-testid={`commandment-locked-${c.number}`} data-state="locked">
      <span className="cmd-numeral" aria-hidden="true">{c.roman}</span>
      <span className="cmd-locked-label">
        <span aria-hidden="true">🔒 </span>
        Locked
      </span>
      <span className="sr-only">Commandment {c.number} of 10, locked until you reach Mount Sinai.</span>
    </li>
  );
}

/** The light, cloud and fire band. Ornament only: no figure of God is ever drawn. */
export function SinaiBand() {
  return <div className="cmd-band" aria-hidden="true"><span className="cmd-band-glow" /><span className="cmd-band-cloud" /><span className="cmd-band-fire" /></div>;
}

export function LockedPanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className="cmd-locked-panel" data-testid="commandments-locked" role="note">
      <p className="cmd-locked-title"><span aria-hidden="true">🔒 </span>{LOCKED_TITLE}</p>
      {compact ? null : <p className="cmd-locked-body">{LOCKED_BODY}</p>}
      <Link href={SINAI_SCENE_HREF} className="hub-btn primary cmd-btn" data-testid="commandments-go-sinai">
        Go to {SINAI_SCENE_TITLE}
      </Link>
    </div>
  );
}

/**
 * The whole set. Locked until the reader reaches Sinai; then the preface (Exodus 20:1-2) and ten cards.
 * `showPreface` is off in My Album, where the shelf header already frames the set.
 */
export function TenCommandmentsSet({
  showPreface = true,
  forceState,
  preface: initialPreface,
  texts: initialTexts,
}: {
  showPreface?: boolean;
  forceState?: "locked" | "unlocked";
  preface?: string;
  texts?: readonly string[];
}) {
  const live = useCommandmentsUnlock();
  const ready = forceState ? true : live.ready;
  const unlocked = forceState ? forceState === "unlocked" : live.unlocked;
  const [loaded, setLoaded] = useState<{ preface: string; texts: string[] } | null>(() =>
    initialPreface !== undefined && initialTexts !== undefined
      ? { preface: initialPreface, texts: [...initialTexts] }
      : null,
  );

  useEffect(() => {
    if (!ready || !unlocked || loaded) return;
    let cancelled = false;
    void import("@/lib/tenCommandments").then((mod) => {
      if (cancelled) return;
      setLoaded({ preface: mod.prefaceText(), texts: COMMANDMENTS.map((c) => mod.commandmentText(c)) });
    });
    return () => {
      cancelled = true;
    };
  }, [ready, unlocked, loaded]);

  useEffect(() => {
    if (!ready || !unlocked || !loaded) return;
    const id = window.location.hash.replace(/^#/, "");
    if (!/^commandment-\d+$/.test(id)) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 80);
    return () => window.clearTimeout(t);
  }, [ready, unlocked, loaded]);

  if (!ready) {
    return <p className="muted" data-testid="commandments-loading">Loading…</p>;
  }

  if (!unlocked) {
    return (
      <div className="cmd-set" data-testid="commandments-set" data-state="locked">
        <LockedPanel />
        <ol className="cmd-grid" aria-label="The Ten Commandments, locked">
          {COMMANDMENTS.map((c) => (
            <LockedCard key={c.number} c={c} />
          ))}
        </ol>
      </div>
    );
  }

  if (!loaded) {
    return <p className="muted" data-testid="commandments-loading">Loading…</p>;
  }

  return (
    <div className="cmd-set" data-testid="commandments-set" data-state="unlocked">
      {showPreface ? (
        <figure className="cmd-preface" data-testid="commandments-preface">
          <blockquote><p>{loaded.preface}</p></blockquote>
          <figcaption>{PREFACE_REF}</figcaption>
        </figure>
      ) : null}
      <ol className="cmd-grid" aria-label="The Ten Commandments">
        {COMMANDMENTS.map((c, index) => (
          <CommandmentCard key={c.number} c={c} text={loaded.texts[index] ?? ""} />
        ))}
      </ol>
      <p className="cmd-fine cmd-numbering" data-testid="commandments-numbering">{NUMBERING_NOTE}</p>
    </div>
  );
}
