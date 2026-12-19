import { hasLandingPage } from "@/lib/bookLanding";

export function profileHref(slug: string, personId: string): string {
  return `/person/${slug}/${personId}`;
}

export function albumCardHref(cardId: string): string {
  return `/collection?tab=cards&card=${encodeURIComponent(cardId)}`;
}

/** The book page's People group, so "back" from a profile lands on the cast list. */
export function peopleBackHref(slug: string): string {
  return hasLandingPage(slug) ? `/book/${slug}#people` : `/book/${slug}#hub-cast`;
}
