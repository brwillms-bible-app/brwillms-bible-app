import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { TopicBottomBack } from "@/components/topics/TopicBottomBack";
import { notFound } from "next/navigation";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { getTopicDetail } from "@/lib/topics/naves";
import { TopicNoteMarker } from "@/components/topics/TopicNoteMarker";
import { CrisisNote } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";
import type { ResolvedTopicVerse } from "@/lib/topics/types";
import type { TopicNote } from "@/lib/topics/notes";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopicDetail(slug);
  if (!topic) return { title: "Topic not found" };
  return {
    title: topic.title + " — Bible Subject",
    description: "Scripture verses on " + topic.title + ", linked into Emmaus.",
  };
}

function Markers({ numbers, anchorId, notes }: { numbers?: number[]; anchorId?: string; notes: TopicNote[] }) {
  if (!numbers || numbers.length === 0) return null;
  return (
    <span id={anchorId} className="topic-note-markers">
      {numbers.map((n) => {
        const note = notes.find((x) => x.n === n);
        return note ? <TopicNoteMarker key={n} n={n} text={note.text} noteId={note.id} /> : null;
      })}
    </span>
  );
}

function VerseCard({ v, notes, startHere }: { v: ResolvedTopicVerse; notes: TopicNote[]; startHere?: boolean }) {
  return (
    <li
      className={"topic-verse-card " + (v.isOpenBook ? "is-open-book" : "is-coming-soon")}
      data-testid={startHere ? "topic-start-here-verse" : v.isOpenBook ? "topic-verse-open" : "topic-verse-coming-soon"}
    >
      <div className="topic-verse-head">
        <span className="topic-verse-ref-wrap">
          <Link href={v.href} className="topic-verse-ref">
            {v.label}
          </Link>
          <Markers numbers={v.noteNumbers} anchorId={v.anchorId} notes={notes} />
        </span>
        <Link href={v.href} className={"topic-book-badge " + (v.isOpenBook ? "is-open" : "is-soon")}>
          {v.isOpenBook ? "Open in Emmaus" : "Coming soon · BSB text"}
        </Link>
      </div>
      {v.text ? <p className="topic-verse-text">{v.text}</p> : null}
      {v.contextNote ? (
        <p className="topic-context-note" data-testid="topic-context-note">
          {v.contextNote}
        </p>
      ) : null}
    </li>
  );
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Full 1896 index, no caps.
  const topic = getTopicDetail(slug);
  if (!topic) notFound();
  const notes = topic.notes ?? [];
  const crisis = topic.crisis ? buildFeelingFinderData() : null;

  return (
    <div className="topic-page" data-testid="topic-page" data-topic-slug={topic.slug}>
      <PageBack fallback={{ href: "/on-your-mind", label: "What's on your mind today?", origin: "on-your-mind" }} selfPath={`/topics/${topic.slug}`} />
      <SetPalette palette={DEFAULT_PALETTE} />

      {crisis ? (
        <div className="topic-crisis" data-testid="topic-crisis">
          <CrisisNote passages={crisis.crisisPassages} bridge={crisis.crisisBridge} />
        </div>
      ) : null}

      <header className="topic-b2-header">
        <p className="home-hero-eyebrow">Subject Guide</p>
        <h1 className="topic-title" data-testid="topic-title">
          {topic.title}
        </h1>
        {!topic.openBibleOnly ? (
          <p className="topic-summary" data-testid="topic-summary">
            {topic.redirectedFrom ? (
              <>Showing cross-referenced entry for <strong>{topic.redirectedFrom}</strong>. </>
            ) : null}
            {topic.refCount} mapped Scripture {topic.refCount === 1 ? "reference" : "references"}
            {" · "}
            <strong>{topic.openBookRefCount}</strong> in open Emmaus books
            {" · "}
            {topic.comingSoonRefCount} in coming-soon books (plain BSB text)
          </p>
        ) : null}
      </header>

      <div className="topic-b2-grid">
        <aside className="topic-b2-left" aria-label="Key verses and related subjects">
          {topic.topLayer ? (
            <section className="b2-rail-card topic-b2-key-summary" aria-label="Key verses quick list">
              <h2 className="b2-rail-title">Key verses</h2>
              <ul className="topic-b2-key-links">
                {topic.topLayer.refs.slice(0, 8).map((v) => (
                  <li key={"quick-" + v.label}>
                    <Link href={v.href} className="topic-b2-key-link">
                      {v.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {topic.seeAlso.length > 0 ? (
            <section className="topic-seealso" aria-label="Related subjects" data-testid="topic-seealso">
              <h2 className="topic-seealso-title">Related subjects</h2>
              <ul className="topic-chips">
                {topic.seeAlso.map((rel) => (
                  <li key={rel.slug}>
                    <Link href={rel.href} className="topic-chip" data-testid={"topic-seealso-" + rel.slug}>
                      {rel.title}
                      {rel.refCount > 0 ? <span className="topic-chip-count">{rel.refCount}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>

        <div className="topic-b2-center">
          {topic.topLayer ? (
            <section
              className="topic-start-here"
              aria-labelledby="topic-start-here-title"
              data-testid="topic-top-layer"
              data-top-kind={topic.topLayer.kind}
            >
              <h2 id="topic-start-here-title" className="topic-start-here-title">
                {topic.topLayer.title}
              </h2>
              <p className="topic-start-here-intro">{topic.topLayer.intro}</p>
              <ul className="topic-verse-list">
                {topic.topLayer.refs.map((v) => (
                  <VerseCard key={v.label} v={v} notes={notes} startHere />
                ))}
              </ul>
              <p className="topic-context-reminder" data-testid="topic-context-reminder">
                Tap any verse to read it in its full chapter.
              </p>
            </section>
          ) : null}

          {topic.subtopics.length > 0 ? (
            <h2 className="topic-index-title" data-testid="topic-index-title">
              Deep study
            </h2>
          ) : null}
          {topic.subtopics.length > 0 ? (
            <div className="topic-subtopics" data-testid="topic-subtopics">
              {topic.subtopics.map((st, idx) => (
                <section key={st.label + "-" + idx} className="topic-subtopic" data-testid="topic-subtopic">
                  <h3 className="topic-subtopic-title" id={st.noteNumbers?.length ? undefined : st.anchorId}>
                    {st.label}
                    <Markers numbers={st.noteNumbers} anchorId={st.anchorId} notes={notes} />
                  </h3>
                  <ul className="topic-verse-list">
                    {st.refs.map((v, vi) => (
                      <VerseCard key={v.bookSlug + "-" + v.label + "-" + vi} v={v} notes={notes} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="topic-b2-right" aria-label="Study notes and context">
          <section className="b2-rail-card topic-b2-context-card" aria-label="Reading in context">
            <h2 className="b2-rail-title">Read in full context</h2>
            <p className="b2-rail-status">
              Single verses are starting doors, not the whole story. Tap any reference to open its full chapter and read the
              verses before and after.
            </p>
          </section>

          {notes.length > 0 ? (
            <section className="topic-notes" aria-labelledby="topic-notes-title" data-testid="topic-notes">
              <h2 id="topic-notes-title" className="topic-notes-title">
                Study notes
              </h2>
              <ol className="topic-notes-list">
                {notes.map((note) => (
                  <li key={note.id} id={note.id} className="topic-note-item" data-testid={"topic-note-" + note.n}>
                    <p>{note.text}</p>
                    <a href={"#" + note.backId} className="topic-note-back">
                      {note.backLabel} ↑
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <p className="topic-attribution" data-testid="topic-attribution">
            <>
              Key verses:{" "}
              <a href="https://www.openbible.info/topics/" rel="noopener noreferrer" target="_blank">
                OpenBible.info Topical Bible
              </a>
              , licensed under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener noreferrer" target="_blank">
                CC BY 4.0
              </a>{" "}
              (filtered and adapted; verse text from the BSB).{" "}
            </>
            Subject index: Orville J. Nave, <em>Nave&apos;s Topical Bible</em> (1896), public domain. Structured dataset:{" "}
            <a href="https://github.com/BradyStephenson/bible-data" rel="noopener noreferrer" target="_blank">
              BibleData
            </a>{" "}
            by Brady Stephenson, licensed under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener noreferrer" target="_blank">
              CC BY 4.0
            </a>
            . Scripture quotations from the Berean Standard Bible.
          </p>
        </aside>
      </div>

      <div className="topic-nav-links">
        <Link href="/on-your-mind" className="meet-jesus-intro-home">
          ← What&apos;s on your mind today?
        </Link>
        <TopicBottomBack />
      </div>
    </div>
  );
}
