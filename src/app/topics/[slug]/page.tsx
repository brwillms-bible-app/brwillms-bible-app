import Link from "next/link";
import { notFound } from "next/navigation";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { getTopicDetail } from "@/lib/topics/naves";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopicDetail(slug, { maxTotalRefs: 12 });
  if (!topic) return { title: "Topic not found" };
  return {
    title: topic.title + " — Bible Subject",
    description: "Scripture verses on " + topic.title + " from Nave's Topical Bible, linked into Emmaus.",
  };
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopicDetail(slug, { maxRefsPerSubtopic: 16, maxTotalRefs: 120 });
  if (!topic) notFound();

  return (
    <div className="topic-page" data-testid="topic-page" data-topic-slug={topic.slug}>
      <SetPalette palette={DEFAULT_PALETTE} />
      <p className="home-hero-eyebrow">Nave&apos;s Topical Bible · Subject Guide</p>
      <h1 className="topic-title" data-testid="topic-title">
        {topic.title}
      </h1>
      <p className="topic-summary">
        {topic.redirectedFrom ? (
          <>Showing cross-referenced verses for <strong>{topic.redirectedFrom}</strong>. </>
        ) : null}
        {topic.refCount} mapped Scripture {topic.refCount === 1 ? "reference" : "references"}
        {topic.openBookRefCount > 0 ? (
          <> · <strong>{topic.openBookRefCount}</strong> in open Emmaus books</>
        ) : null}
        {topic.comingSoonRefCount > 0 ? (
          <> · {topic.comingSoonRefCount} in coming-soon books (plain BSB text)</>
        ) : null}
      </p>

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

      <div className="topic-subtopics" data-testid="topic-subtopics">
        {topic.subtopics.map((st, idx) => (
          <section key={st.label + "-" + idx} className="topic-subtopic" data-testid="topic-subtopic">
            <h2 className="topic-subtopic-title">{st.label}</h2>
            <ul className="topic-verse-list">
              {st.refs.map((v) => (
                <li
                  key={v.bookSlug + "-" + v.label + "-" + idx}
                  className={"topic-verse-card " + (v.isOpenBook ? "is-open-book" : "is-coming-soon")}
                  data-testid={v.isOpenBook ? "topic-verse-open" : "topic-verse-coming-soon"}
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
          </section>
        ))}
      </div>

      <p className="topic-attribution" data-testid="topic-attribution">
        Subject index: {topic.attribution} (Public Domain). Scripture quotations from the Berean Standard Bible.
      </p>

      <div className="topic-nav-links">
        <Link href="/on-your-mind" className="meet-jesus-intro-home">
          ← What&apos;s on your mind today?
        </Link>
        <Link href="/" className="meet-jesus-intro-home">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
