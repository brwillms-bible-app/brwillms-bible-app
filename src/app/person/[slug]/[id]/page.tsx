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
import { personBackWithRail, personSceneWithRail } from "@/lib/meetJesusRail";
import { joinTrail, resolveReturnOrigin, withFrom } from "@/lib/returnOrigin";
import { PersonScenesList } from "@/components/person/PersonScenesList";
import { sceneWhoReturnHref, WHO_PANEL_VALUE } from "@/lib/personBack";
import { inHistoryForPerson } from "@/lib/inHistory";
import { InHistorySection } from "@/components/InHistorySection";
import "@/app/person-profile.css";

export const dynamic = "force-dynamic";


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
  searchParams?: Promise<{
    from?: string | string[];
    via?: string | string[];
    railFrom?: string | string[];
    panel?: string | string[];
    rail?: string | string[];
  }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const from = query?.from;
  const profile = personProfile(slug, id);
  if (!profile) notFound();
  const { person, card, keyVerse, scenes } = profile;
  const historyEntries = inHistoryForPerson(slug, person.id);
  // Back goes where the reader came from (?from=), otherwise to the book's People section.
  const legacyBack = personBackTarget(from, { slug, name: profile.bookName }, {
    panel: query?.panel,
    rail: query?.rail,
    railFrom: query?.railFrom,
  });
  const resolved = resolveReturnOrigin(from, query?.via);
  const back =
    resolved && resolved.href.split(/[?#]/)[0] !== `/person/${slug}/${id}`
      ? { ...legacyBack, href: resolved.href, label: legacyBack.origin === "people" ? resolved.label : legacyBack.label }
      : legacyBack;
  // Opened from the guided Meet Jesus rail (?railFrom=): Back returns to the scene still in rail mode.
  back.href = personBackWithRail(back.href, query?.railFrom);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const fromSceneId =
    back.origin === "scene" && typeof first(from) === "string" ? first(from)!.trim().slice("scene:".length) : null;
  const fromWho = Boolean(fromSceneId) && first(query?.panel) === WHO_PANEL_VALUE;
  const sceneItems = scenes.map((sc) => {
    // The scene this profile was opened from (via its Who list): return to that Who list, not the top.
    const href =
      fromWho && sc.id === fromSceneId
        ? sceneWhoReturnHref(sc.id, {
            rail: first(query?.rail) === "meet-jesus",
            railFrom: first(query?.railFrom) ?? null,
          })
        : query?.rail || query?.railFrom
          ? personSceneWithRail(`/scene/${sc.id}`, query?.rail, query?.railFrom)
          : withFrom(`/scene/${sc.id}`, `person:${slug}:${id}`, joinTrail(first(from), first(query?.via)));
    return { id: sc.id, title: sc.title, reference: sc.reference, built: sc.built, href };
  });

  return (
    <div className="person-page" data-testid="person-page" data-book={slug} data-person={person.id}>
      <SetWalkingThrough bookName={profile.bookName} />
      <SetPalette palette={paletteForBookSlug(slug)} />
      {fromWho ? (
        // Opened from a scene's Who list: a clear, thumb-friendly way back to that list.
        <Link
          href={back.href}
          className="back-btn person-back-who"
          data-testid="back-button"
          data-who-return="true"
          aria-label={back.label}
        >
          <span aria-hidden="true">←</span> {back.label}
        </Link>
      ) : (
        <BackButton href={back.href} label={back.label} />
      )}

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
          <PersonScenesList scenes={sceneItems} />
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
