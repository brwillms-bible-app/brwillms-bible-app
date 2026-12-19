"use client";

import { useEffect, useState } from "react";
import { DivineSpeechLegend } from "@/components/scripture/JesusMark";
import { divineLegendFlags } from "@/lib/speech/jesusMark";
import { EsvNotice } from "@/components/EsvNotice";
import { useAppSettings } from "@/components/useAppSettings";
import type { BsbVerse } from "@/lib/scripture/bsbGenesis";
import { isPdTranslationId, PD_ATTRIBUTIONS } from "@/lib/scripture/pdMeta";
import { SyncedSpeechPassage } from "@/components/SyncedSpeechPassage";
import { layoutVersesWithSegments, layoutVersesWithSpeakerMarks } from "@/lib/speech/sync";
import type { SpeechSegment } from "@/lib/speech/segments";
import { BsbPublicDomainNote, ScriptureText } from "./ScriptureText";

export function ScripturePane({
  reference,
  verses,
  heading,
  segments,
  redLetterSpeakers,
}: {
  reference: string;
  verses: BsbVerse[];
  heading?: string;
  segments?: SpeechSegment[];
  redLetterSpeakers?: readonly string[];
}) {
  const settings = useAppSettings();
  const translation = settings.translation;
  const [esvText, setEsvText] = useState<string[] | null>(null);
  const [esvError, setEsvError] = useState<string | null>(null);
  const [esvLoading, setEsvLoading] = useState(false);
  const [pdVerses, setPdVerses] = useState<BsbVerse[] | undefined>(undefined);
  const [pdLoading, setPdLoading] = useState(false);

  useEffect(() => {
    if (translation !== "esv") {
      setEsvText(null);
      setEsvError(null);
      setEsvLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setEsvLoading(true);
    setEsvError(null);
    setEsvText(null);
    void fetch(`/api/passage?ref=${encodeURIComponent(reference)}&translation=esv`, {
      cache: "no-store",
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) {
          setEsvError(typeof body?.message === "string" ? body.message : "Could not load the ESV passage.");
          return;
        }
        if (Array.isArray(body.passages) && body.passages.length) {
          setEsvText(body.passages);
          return;
        }
        if (Array.isArray(body.verses) && body.verses.length) {
          setEsvText(body.verses.map((verse: { number: number; text: string }) => `${verse.number} ${verse.text}`));
          return;
        }
        setEsvError("Could not load the ESV passage.");
      })
      .catch((error: unknown) => {
        if ((error as Error)?.name !== "AbortError") setEsvError("Could not load the ESV passage.");
      })
      .finally(() => setEsvLoading(false));
    return () => ctrl.abort();
  }, [translation, reference]);

  useEffect(() => {
    if (!isPdTranslationId(translation)) {
      setPdVerses(undefined);
      setPdLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setPdLoading(true);
    setPdVerses(undefined);
    void fetch(`/api/passage?ref=${encodeURIComponent(reference)}&translation=${encodeURIComponent(translation)}`, {
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const body = await res.json();
        if (res.ok && Array.isArray(body.verses) && body.verses.length > 0) {
          setPdVerses(
            body.verses.map((v: { number: number; text: string }) => ({ verse: v.number, text: v.text })),
          );
        } else {
          setPdVerses([]);
        }
      })
      .catch((error: unknown) => {
        if ((error as Error)?.name !== "AbortError") setPdVerses([]);
      })
      .finally(() => setPdLoading(false));
    return () => ctrl.abort();
  }, [translation, reference]);

  const shownVerses = translation === "bsb" ? verses : pdVerses;
  const showBsbNote = translation === "bsb";
  const narrationNote = translation !== "bsb";
  const officialLayout =
    segments && segments.length
      ? layoutVersesWithSegments(
          verses.map((verse) => ({ number: verse.verse, text: verse.text })),
          segments,
        )
      : undefined;
  const speakerLayout =
    shownVerses && shownVerses.length && segments && segments.length
      ? layoutVersesWithSpeakerMarks(
          shownVerses.map((verse) => ({ number: verse.verse, text: verse.text })),
          segments,
          officialLayout,
        )
      : undefined;

  return (
    <div data-testid="scripture-pane" data-translation={translation}>
      {translation === "esv" ? (
        <section className="scripture-text" data-testid="scripture-text" aria-label={reference}>
          {heading ? <h2 className="scripture-heading">{heading}</h2> : null}
          <p className="scripture-ref">{reference} · ESV</p>
          {esvLoading ? <p className="scripture-status">Loading the ESV…</p> : null}
          {esvError ? <p className="scripture-status">{esvError}</p> : null}
          {esvText
            ? esvText.map((block, index) => (
                <div className="passage" key={index}>
                  {block}
                </div>
              ))
            : null}
        </section>
      ) : pdLoading ? (
        <section className="scripture-text" data-testid="scripture-text" aria-label={reference}>
          {heading ? <h2 className="scripture-heading">{heading}</h2> : null}
          <p className="scripture-ref">{reference} · {translation.toUpperCase()}</p>
          <p className="scripture-status">Loading the {translation.toUpperCase()}…</p>
        </section>
      ) : shownVerses && shownVerses.length > 0 ? (
        speakerLayout ? (
          <section className="scripture-text" data-testid="scripture-text" aria-label={reference}>
            {heading ? <h2 className="scripture-heading">{heading}</h2> : null}
            <p className="scripture-ref">{reference}{translation !== "bsb" ? ` · ${translation.toUpperCase()}` : ""}</p>
            <SyncedSpeechPassage
              verses={speakerLayout}
              activeVerse={-1}
              redLetterSpeakers={redLetterSpeakers}
              verseReferencePrefix={reference}
            />
            {redLetterSpeakers && redLetterSpeakers.length > 0 ? (
              <DivineSpeechLegend
                {...divineLegendFlags(speakerLayout, reference)}
              />
            ) : null}
          </section>
        ) : (
          <ScriptureText reference={reference} verses={shownVerses} heading={heading} />
        )
      ) : (
        <section className="scripture-text" data-testid="scripture-text" aria-label={reference}>
          <p className="scripture-status">This translation is available for Genesis 1–50 and John only.</p>
        </section>
      )}
      {translation === "esv" ? <EsvNotice compact /> : null}
      {showBsbNote ? <BsbPublicDomainNote /> : null}
      {isPdTranslationId(translation) ? (
        <p className="scripture-bsb-note" data-testid="pd-attribution">
          {PD_ATTRIBUTIONS[translation]}
        </p>
      ) : null}
      {narrationNote ? (
        <p className="scripture-narration-note" data-testid="narration-bsb-note">
          Narration reads the BSB
        </p>
      ) : null}
    </div>
  );
}
