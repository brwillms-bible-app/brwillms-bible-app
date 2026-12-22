import { START_SCENE_BLURB, type ContinueChoice, type SceneSummary } from "@/lib/continueProgress";
import { SCOPE_LABEL } from "@/lib/v1Scope";
import { RESUME_START_LABEL, resumeContinueLabel } from "@/lib/resumeLabel";

/**
 * What the Home page leads with. Exactly one card:
 * - "plan": the reader follows a reading plan, so Today's reading leads.
 * - "continue": the reader has a last place (or a next scene), so Continue leads.
 * - "start": nothing read yet, so a Start card opens Genesis 1.
 * "Continue listening" is a separate bar that sits above any of these, and only while audio is mid-play.
 */
export type HomeTopState = "plan" | "continue" | "start";

export function homeTopState(input: { planActive: boolean; choiceKind: ContinueChoice["kind"] }): HomeTopState {
  if (input.planActive) return "plan";
  return input.choiceKind === "start" ? "start" : "continue";
}

export interface HomeContinueView {
  eyebrow: string;
  title: string;
  /** Passage or chapter line under the title; null when it would only repeat the title. */
  passage: string | null;
  /** One short sentence, used only by the Start card. */
  blurb: string | null;
  ctaLabel: string;
  href: string;
  image: string | null;
}

/** No saved position: the button starts, so it never says "Continue" (audit finding 8). */
export const HOME_START_CTA = RESUME_START_LABEL;
export const HOME_CONTINUE_EYEBROW = "Pick up where you left off";
/** Saved position: "Continue <Book> <n>" (see resumeContinueLabel). Kept for older imports. */
export const HOME_CONTINUE_CTA = "Continue reading";

/** Words for the one Continue card, from the existing continue choice (see resolveContinueChoice). */
export function homeContinueView(choice: ContinueChoice, fallback: SceneSummary, hrefFor: (choice: ContinueChoice) => string): HomeContinueView {
  const title = choice.title ?? fallback.title;
  // Only the Start card may borrow the fallback scene's passage. A Continue card never shows another
  // scene's reference under its chapter (H3: "John 20" over "John 1:1-18").
  const passage = choice.passage ?? (choice.kind === "start" ? fallback.passage : null);
  const image = choice.image ?? (choice.kind === "start" ? fallback.image : null);
  const base = {
    title,
    passage: passage && passage !== title ? passage : null,
    image,
    href: hrefFor(choice),
  };
  switch (choice.kind) {
    case "start":
      return { ...base, eyebrow: "Start here", blurb: START_SCENE_BLURB, ctaLabel: HOME_START_CTA };
    case "up-next":
      return { ...base, eyebrow: "Up next", blurb: null, ctaLabel: "Open the scene" };
    case "finished":
      return {
        ...base,
        eyebrow: "Well done",
        title: `You finished ${SCOPE_LABEL}`,
        passage: null,
        blurb: "Every scene is in your album.",
        ctaLabel: "Open My Album",
        href: "/collection",
        image: fallback.image,
      };
    default:
      return {
        ...base,
        eyebrow: HOME_CONTINUE_EYEBROW,
        blurb: null,
        ctaLabel: resumeContinueLabel(base.href, choice.sceneId),
      };
  }
}
