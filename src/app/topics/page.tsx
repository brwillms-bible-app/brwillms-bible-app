import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { TopicBottomBack } from "@/components/topics/TopicBottomBack";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { getTopicDetail } from "@/lib/topics/naves";
import { getChapterContext } from "@/lib/scripture/chapterContext";
import { SubjectGuideWorkspace } from "@/components/topics/SubjectGuideWorkspace";
import { TopicProductionBody } from "@/components/topics/TopicProductionBody";
import { CrisisNote } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Subject Guide — Emmaus",
  description: "Explore Bible subjects with Key verses, Deep study, and live full-chapter context.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function TopicsIndexPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawSlug = Array.isArray(params.topic) ? params.topic[0] : params.topic;
  const topic = getTopicDetail(rawSlug || "grace") ?? getTopicDetail("peace") ?? getTopicDetail("forgiveness");
  if (!topic) {
    return (
      <div className="topic-page ws-page-wrap" data-testid="topic-page">
        <PageBack selfPath="/topics" />
        <h1>Subject Guide</h1>
        <p className="muted">Subjects are being prepared.</p>
      </div>
    );
  }

  const firstRef = topic.topLayer?.refs?.[0] ?? topic.subtopics[0]?.refs?.[0];
  const initialChapter = firstRef ? getChapterContext(firstRef.bookSlug, firstRef.ref.c) : null;
  const crisis = topic.crisis ? buildFeelingFinderData() : null;

  return (
    <div className="topic-page ws-page-wrap" data-testid="topic-page" data-topic-slug={topic.slug}>
      <PageBack fallback={{ href: "/on-your-mind", label: "What's on your mind today?", origin: "on-your-mind" }} selfPath="/topics" />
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
      <SubjectGuideWorkspace initialTopic={topic} initialChapter={initialChapter} />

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
