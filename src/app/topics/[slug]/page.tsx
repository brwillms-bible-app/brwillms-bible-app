import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { TopicBottomBack } from "@/components/topics/TopicBottomBack";
import { notFound } from "next/navigation";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { getTopicDetail } from "@/lib/topics/naves";
import { getChapterContext } from "@/lib/scripture/chapterContext";
import { SubjectGuideWorkspace } from "@/components/topics/SubjectGuideWorkspace";
import { TopicProductionBody } from "@/components/topics/TopicProductionBody";
import { CrisisNote } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";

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

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopicDetail(slug);
  if (!topic) notFound();
  const crisis = topic.crisis ? buildFeelingFinderData() : null;
  const firstRef = topic.topLayer?.refs?.[0] ?? topic.subtopics[0]?.refs?.[0];
  const initialChapter = firstRef ? getChapterContext(firstRef.bookSlug, firstRef.ref.c) : null;

  return (
    <div className="topic-page ws-page-wrap" data-testid="topic-page" data-topic-slug={topic.slug}>
      <PageBack fallback={{ href: "/on-your-mind", label: "What's on your mind today?", origin: "on-your-mind" }} selfPath={`/topics/${topic.slug}`} />
      <SetPalette palette={DEFAULT_PALETTE} />

      {crisis ? (
        <div className="topic-crisis" data-testid="topic-crisis">
          <CrisisNote passages={crisis.crisisPassages} bridge={crisis.crisisBridge} />
        </div>
      ) : null}

      {/* Phone & narrow screens (< 1200px): the calm production Subject Guide page (Barry, Dec 21, 2026). */}
      <div className="phone-prod-only topics-phone-prod">
        <TopicProductionBody topic={topic} />
      </div>

      {/* Wide & ultra-wide (>= 1200px): the live 3-pane Subject Guide workspace. */}
      <div className="wide-dash-only topics-wide-dash">
      <header className="ws-topic-slug-head">
        <p className="home-hero-eyebrow">Subject Guide</p>
        <h1 className="topic-title" data-testid="topic-title">
          {topic.title}
        </h1>
      </header>

      <SubjectGuideWorkspace initialTopic={topic} initialChapter={initialChapter} hideHeading />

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

      <div className="topic-nav-links">
        <Link href="/on-your-mind" className="meet-jesus-intro-home">
          ← What&apos;s on your mind today?
        </Link>
        <TopicBottomBack />
      </div>
      </div>
    </div>
  );
}
