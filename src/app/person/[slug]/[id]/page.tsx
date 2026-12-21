import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/BackButton";
import { SetPalette } from "@/components/SetPalette";
import { SetWalkingThrough } from "@/components/book/WalkingThrough";
import { PersonPortrait } from "@/components/book/landing/LandingPeople";
import { PersonCardStatus } from "@/components/person/PersonCardStatus";
import { BsbTextNotes } from "@/components/scripture/BsbTextNote";
import { BsbPublicDomainNote } from "@/components/scripture/ScriptureText";
import { paletteForBookSlug } from "@/lib/palette";
import { bsbTextNotesForPassage } from "@/lib/scripture/bsbGenesis";
import { personProfile } from "@/lib/personProfile";
import { personBackTarget } from "@/lib/personBack";
import { joinTrail, resolveReturnOrigin, withFrom } from "@/lib/returnOrigin";
import { personBackWithRail } from "@/lib/meetJesusRail";
import { inHistoryForPerson } from "@/lib/inHistory";
import { InHistorySection } from "@/components/InHistorySection";
import "@/app/person-profile.css";

export const dynamic = "force-dynamic";

const VISIBLE_SCENES = 8;

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const profile = personProfile(slug, id);
  return { title: profile ? `${profile.person.name} in ${profile.bookName}` : "Person" };
}

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams?: Promise<{ from?: string | string[]; via?: string | string[]; railFrom?: string | string[] }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const from = query?.from;
  const profile = personProfile(slug, id);
  if (!profile) notFound();
  const { person, card, keyVerse, scenes } = profile;
  const historyEntries = inHistoryForPerson(slug, person.id);
  // Back goes where the reader came from (?from=), otherwise to the book's People section.
  const legacyBack = personBackTarget(from, { slug, name: profile.bookName });
  // New app-wide origins (book, chapter, plan, topic, person…) resolve through returnOrigin; legacy ones keep personBackTarget.
  const resolved = resolveReturnOrigin(from, query?.via);
  const back =
    resolved && resolved.href.split(/[?#]/)[0] !== `/person/${slug}/${id}`
      ? { ...legacyBack, href: resolved.href, label: legacyBack.origin === "people" ? resolved.label : legacyBack.label }
      : legacyBack;
  // Opened from the guided Meet Jesus rail (?railFrom=): Back returns to the scene still in rail mode.
  back.href = personBackWithRail(back.href, query?.railFrom);
  const shownScenes = scenes.slice(0, VISIBLE_SCENES);
  const moreScenes = scenes.slice(VISIBLE_SCENES);

  const sceneLink = (s: (typeof scenes)[number]) =>
    s.built ? (
      <Link href={personBackWithRail(query?.railFrom ? `/scene/${s.id}` : withFrom(`/scene/${s.id}`, `person:${slug}:${id}`, joinTrail(Array.isArray(from) ? from[0] : from, Array.isArray(query?.via) ? query?.via[0] : query?.via)), query?.railFrom)} className="person-scene-link" data-testid={`person-scene-${s.id}`}>
        <span className="person-scene-title">{s.title}</span>
        <span className="person-scene-ref">{s.reference}</span>
      </Link>
    ) : (
      <span className="person-scene-link is-soon" data-testid={`person-scene-${s.id}`}>
        <span className="person-scene-title">{s.title}</span>
        <span className="person-scene-ref">{s.reference} · coming soon</span>
      </span>
    );

  return (
    <div className="person-page" data-testid="person-page" data-book={slug} data-person={person.id}>
      <SetWalkingThrough bookName={profile.bookName} />
      <SetPalette palette={paletteForBookSlug(slug)} />
      <BackButton href={back.href} label={back.label} />

      <header className="person-head">
        <PersonPortrait row={profile} className="person-portrait" />
        <div className="person-head-text">
          <p className="person-kicker">In {profile.bookName}</p>
          <h1 className="person-name" data-testid="person-name">{person.name}</h1>
          {person.alsoCalled?.length ? <p className="person-also">Also called {person.alsoCalled.join(", ")}</p> : null}
          <p className="person-first">First appears in {person.firstAppearance}</p>
        </div>
      </header>

      <section className="person-section" aria-labelledby="person-who">
        <h2 id="person-who">About {person.name}</h2>
        {profile.hasBio ? (
          <div className="person-bio" data-testid="person-bio">
            {profile.bio.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {person.firstAppearanceNote ? <p className="person-note">{person.firstAppearanceNote}</p> : null}
          </div>
        ) : (
          <p className="person-note" data-testid="person-bio-missing">We haven’t written about {person.name} yet.</p>
        )}
      </section>

      <InHistorySection entries={historyEntries} variant="person" headingId="person-in-history" />

      {keyVerse ? (
        <section className="person-section" aria-labelledby="person-verse" data-testid="person-key-verse">
          <h2 id="person-verse">Key verse</h2>
          {keyVerse.verses ? (
            <blockquote className="person-verse-text">
              {keyVerse.verses.map((v) => (
                <span key={v.verse}>
                  {keyVerse.verses!.length > 1 ? <sup className="scripture-verse-num">{v.verse}</sup> : null}
                  {v.text}{" "}
                </span>
              ))}
            </blockquote>
          ) : null}
          <p className="person-verse-ref">
            {keyVerse.href ? (
              <Link href={keyVerse.href} className="hub-link" data-testid="person-verse-link">
                {keyVerse.ref}
              </Link>
            ) : (
              keyVerse.ref
            )}
            {keyVerse.verses ? " (BSB)" : ""}
          </p>
          {keyVerse.verses ? <BsbTextNotes notes={bsbTextNotesForPassage(keyVerse.ref)} /> : null}
          {keyVerse.verses ? <BsbPublicDomainNote /> : null}
        </section>
      ) : null}

      {scenes.length > 0 ? (
        <section className="person-section" aria-labelledby="person-scenes" data-testid="person-scenes">
          <h2 id="person-scenes">{scenes.length === 1 ? "Scene" : "Scenes"} with {person.name}</h2>
          <ul className="person-scenes">
            {shownScenes.map((s) => (
              <li key={s.id}>{sceneLink(s)}</li>
            ))}
          </ul>
          {moreScenes.length > 0 ? (
            <details className="person-more">
              <summary>Show {moreScenes.length} more scenes</summary>
              <ul className="person-scenes">
                {moreScenes.map((s) => (
                  <li key={s.id}>{sceneLink(s)}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </section>
      ) : null}

      <section className="person-section" aria-labelledby="person-card" data-testid="person-card-section">
        <h2 id="person-card">Trading card</h2>
        <PersonCardStatus slug={slug} card={card} name={person.name} scene={profile.cardScene} />
        <p className="person-fine">Anyone can read about {person.name} here. Only the trading card is earned, by reading its scene.</p>
      </section>
    </div>
  );
}
