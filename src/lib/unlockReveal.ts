import {
  cardsUnlockingOnScene,
  getCollectionCard,
  type CollectionCard,
} from "@/lib/cards";

export type UnlockRevealStep = "burst" | "card" | "added";

export const UNLOCK_REVEAL_STEPS: readonly UnlockRevealStep[] = ["burst", "card", "added"];

/** Elapsed milliseconds from reveal start until each animated step. */
export const UNLOCK_REVEAL_STEP_AT_MS: Record<UnlockRevealStep, number> = {
  burst: 0,
  card: 550,
  added: 1250,
};

/** Safety cap: if timers stall, force the final visible step. */
export const UNLOCK_REVEAL_SAFETY_MS = 2500;

export const DEMO_REVEAL_DEFAULT_CARD_ID = "char-adam";

export function isUnlockRevealDemo(demo: string | null | undefined): boolean {
  return demo === "reveal";
}

export function parseUnlockRevealStep(value: string | null | undefined): UnlockRevealStep | null {
  if (value === "burst" || value === "card" || value === "added") return value;
  return null;
}

export function parseUnlockRevealDemo(params: { get(name: string): string | null } | null | undefined): {
  active: boolean;
  step: UnlockRevealStep | null;
} {
  if (!params) return { active: false, step: null };
  if (params.get("demo") !== "reveal") return { active: false, step: null };
  const step = parseUnlockRevealStep(params.get("step") ?? params.get("revealStep"));
  return { active: true, step };
}

export function revealStepAt(elapsedMs: number): UnlockRevealStep {
  if (elapsedMs >= UNLOCK_REVEAL_STEP_AT_MS.added) return "added";
  if (elapsedMs >= UNLOCK_REVEAL_STEP_AT_MS.card) return "card";
  return "burst";
}

export function unlockRevealAnnouncement(cards: { title: string }[]): string {
  if (cards.length === 0) return "";
  if (cards.length === 1) {
    return `Added to your collection. You earned ${cards[0].title}.`;
  }
  const names = cards.map((card) => card.title).join(", ");
  return `Added to your collection. You earned ${cards.length} cards: ${names}.`;
}

/** Cards to show for ?demo=reveal. Collection fallback is a Genesis 1–50 card. Scene pages use that scene's earnable cards. */
export function cardsForUnlockRevealDemo(bookId: string, sceneId?: string): CollectionCard[] {
  if (sceneId) {
    const unlockable = cardsUnlockingOnScene(sceneId, bookId);
    if (unlockable.length > 0) return unlockable;
  }
  const fallback = getCollectionCard(DEMO_REVEAL_DEFAULT_CARD_ID);
  return fallback ? [fallback] : [];
}

export { focusableElements, trapTabKey, tabWrapAction } from "@/lib/focusTrap";
export type { TabWrapAction } from "@/lib/focusTrap";
