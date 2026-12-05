import Link from "next/link";
import { bookIntros } from "@/lib/content";
import { v1HomeScenesByBook } from "@/lib/v1Scope";
import { hubHrefForBook } from "@/lib/books";
import { BookIntroCard } from "@/components/BookIntroCard";
import { HomeStoryFocus } from "@/components/HomeStoryFocus";
import { SceneStatusCard } from "@/components/SceneStatusCard";
import { OtBookSynopses } from "@/components/OtBookSynopses";
import { NtBookSynopses } from "@/components/NtBookSynopses";
import { parseCarouselLabelStyle } from "@/lib/carouselLabel";
import { SectionHeader } from "@/components/SectionHeader";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = params.label;
  const labelStyle = parseCarouselLabelStyle(Array.isArray(raw) ? raw[0] : raw);
  return (
    <div className="home">
      <SetPalette palette={DEFAULT_PALETTE} />
      <SectionHeader
        variant="brand"
        title="Emmaus"
        subtitle="A Journey with God"
        lede="Explore the Bible, one picture at a time"
      >
        <Link href="/timeline" className="hub-btn secondary home-timeline-link" data-testid="home-timeline-link">
          Bible timeline
        </Link>
      </SectionHeader>
      <HomeStoryFocus labelStyle={labelStyle}>
      <OtBookSynopses />
      <NtBookSynopses />
      <div id="home-scenes" className="home-scenes">
      {v1HomeScenesByBook().map(({ book, scenes }) => (
        <section key={book} className="book-row">
          <div className="scenes">
            <div className="book-row-head">
              <h2>
                {hubHrefForBook(book) ? (
                  <Link href={hubHrefForBook(book)!} className="hub-link">
                    {book}
                  </Link>
                ) : (
                  book
                )}
              </h2>
            </div>
            <div className="grid">
              {scenes.map((s) => (
                <SceneStatusCard key={s.id} href={`/scene/${s.id}`} sceneId={s.id} className="scene-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.image ? <img src={s.image} alt={s.title} loading="lazy" decoding="async" /> : null}
                  <div>
                    <strong>{s.title}</strong>
                    <span>{s.passage}</span>
                  </div>
                </SceneStatusCard>
              ))}
            </div>
          </div>
          <BookIntroCard name={book} intro={bookIntros[book]} hubHref={hubHrefForBook(book)} />
        </section>
      ))}
      </div>
      <p className="fineprint home-source-note">
        The base text is the Berean Standard Bible, which is in the public domain.
      </p>
      </HomeStoryFocus>
    </div>
  );
}
