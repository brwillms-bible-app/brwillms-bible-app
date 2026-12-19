/** Review-link ids (?review=...). Data-free, so the layout can check the link without loading the seeding code. */
export const REVIEW_TOUR_VALUES = ["first-visit", "john-day1", "after-day1", "explore", "settings", "resume-v6", "resume-v6-legacy"] as const;
export type ReviewTourId = (typeof REVIEW_TOUR_VALUES)[number];

export function parseReviewTour(raw: string | null | undefined): ReviewTourId | null {
  return (REVIEW_TOUR_VALUES as readonly string[]).includes(raw ?? "") ? (raw as ReviewTourId) : null;
}
