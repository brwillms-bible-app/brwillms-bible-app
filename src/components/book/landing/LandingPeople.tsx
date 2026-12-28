import { isGodOrLordPerson } from "@/lib/divinePeople";
import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { CardSilhouette } from "@/components/collection/CardFrontArt";
import { cardState, sceneForCard, scenesForEvaluatingCard, scenesForBook, typeLabel, cardFrontVisual, visibleCardsForBook, type CollectionCard } from "@/lib/cards";
import type { PersonRow } from "@/lib/personProfile";

/** A portrait circle: the painted portrait when there is one, otherwise a tasteful initial. Never a silhouette. */
export function PersonPortrait({ row, className = "landing-portrait" }: { row: Pick<PersonRow, "portrait" | "initial">; className?: string }) {
  return (
    <span className={`${className}${row.portrait ? "" : " is-monogram"}`} data-testid={row.portrait ? undefined : "person-monogram"}>
      {row.portrait ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.portrait.src} srcSet={artSrcSet(row.portrait.src)} sizes="160px" alt="" loading="lazy" decoding="async" style={{ objectPosition: row.portrait.objectPosition }} />
      ) : (
        <span aria-hidden="true">{row.initial}</span>
      )}
    </span>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M3 8.5l3 3 7-7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CardBadge({ earned, ready }: { earned: boolean; ready: boolean }) {
  if (!ready) return <span className="landing-person-badge is-pending" aria-hidden="true" />;
  return earned ? (
    <span className="landing-person-badge is-earned" data-testid="person-badge-earned">
      <CheckIcon />
      In album
    </span>
  ) : (
    <span className="landing-person-badge" data-testid="person-badge-to-earn">Card to earn</span>
  );
}

/** One row per person. The whole row opens that person's profile; the trading card is a small badge. */
export function LandingPeopleList({
  slug,
  rows,
  completed,
  ready,
}: {
  slug: string;
  rows: PersonRow[];
  completed: string[];
  ready: boolean;
}) {
  const bookScenes = scenesForBook(slug);
  return (
    <ul className="landing-people" data-testid="landing-people">
      {rows.map((row) => {
        const { person, card } = row;
        const earned = card ? cardState(card, completed, scenesForEvaluatingCard(card, bookScenes)) === "unlocked" : false;
        const earnable = card ? cardState(card, [], scenesForEvaluatingCard(card, bookScenes)) !== "coming-soon" : false;
        return (
          <li key={person.id} className="landing-person" data-testid={`landing-person-${person.id}`}>
            <Link href={row.href} className="landing-person-link" data-testid={`landing-person-link-${person.id}`}>
              <PersonPortrait row={row} />
              <span className="landing-row-text">
                <span className="landing-row-title">{person.name}</span>
                <span className="landing-row-meta">{person.role}</span>
                {card && earnable ? <CardBadge earned={earned} ready={ready} /> : null}
              </span>
              <span className="landing-person-chevron" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function OtherCardRow({ card, earned, ready, sceneTitle, sceneId, comingSoon }: { card: CollectionCard; earned: boolean; ready: boolean; sceneTitle?: string; sceneId?: string; comingSoon: boolean }) {
  const visual = cardFrontVisual(card);
  return (
    <li className={`landing-other-card${earned ? " is-earned" : ""}`} data-testid={`landing-card-${card.id}`} data-state={earned ? "earned" : comingSoon ? "coming" : "to-earn"}>
      <span className="landing-other-art">
        {earned && visual.kind === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={visual.src} srcSet={artSrcSet(visual.src)} sizes="160px" alt="" loading="lazy" decoding="async" style={{ objectPosition: visual.objectPosition }} />
        ) : (
          <CardSilhouette />
        )}
      </span>
      <span className="landing-row-text">
        <span className="landing-row-title">{card.title}</span>
        <span className="landing-row-meta">{typeLabel(card.type)}</span>
      </span>
      {!ready ? null : earned ? (
        <span className="landing-person-badge is-earned">
          <CheckIcon />
          In album
        </span>
      ) : !comingSoon && sceneId ? (
        <Link href={`/scene/${sceneId}`} className="landing-card-hint">
          Read {sceneTitle ?? "its scene"} to earn it
        </Link>
      ) : (
        <span className="landing-card-hint">Card coming</span>
      )}
    </li>
  );
}

/** Cards that aren't a person (places, moments, promises, journeys): a compact list under the cast. */
export function LandingOtherCards({
  slug,
  bookName,
  rows,
  completed,
  ready,
}: {
  slug: string;
  bookName: string;
  rows: PersonRow[];
  completed: string[];
  ready: boolean;
}) {
  const usedCardIds = new Set(rows.map((r) => r.card?.id).filter((id): id is string => Boolean(id)));
  const others = visibleCardsForBook(slug).filter((card) => !usedCardIds.has(card.id) && !isGodOrLordPerson(card.characterId ?? card.id, card.title));
  if (others.length === 0) return null;
  const bookScenes = scenesForBook(slug);
  return (
    <>
      <div className="landing-cards-head">
        <h3>Other cards in {bookName}</h3>
        <Link href="/collection" className="hub-link">
          My Album
        </Link>
      </div>
      <p className="landing-fine">Places, moments, and promises. Read their scene to earn each one.</p>
      <ul className="landing-other-cards" data-testid="landing-cards">
        {others.map((card) => {
          const resolved = scenesForEvaluatingCard(card, bookScenes);
          const state = cardState(card, completed, resolved);
          const scene = sceneForCard(card, resolved);
          return (
            <OtherCardRow
              key={card.id}
              card={card}
              earned={state === "unlocked"}
              ready={ready}
              comingSoon={state === "coming-soon"}
              sceneTitle={scene?.title}
              sceneId={scene?.status === "built" ? scene.id : undefined}
            />
          );
        })}
      </ul>
    </>
  );
}
