import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { cardsForScene, getCollectionCard, isCardUnlockable } from "@/lib/cards";
import {
  DEMO_REVEAL_DEFAULT_CARD_ID,
  UNLOCK_REVEAL_SAFETY_MS,
  UNLOCK_REVEAL_STEP_AT_MS,
  UNLOCK_REVEAL_STEPS,
  cardsForUnlockRevealDemo,
  isUnlockRevealDemo,
  parseUnlockRevealDemo,
  parseUnlockRevealStep,
  revealStepAt,
  unlockRevealAnnouncement,
} from "@/lib/unlockReveal";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("unlock reveal demo helpers", () => {
  it("treats only demo=reveal as the on-demand celebration trigger", () => {
    expect(isUnlockRevealDemo("reveal")).toBe(true);
    expect(isUnlockRevealDemo("unlock-some")).toBe(false);
    expect(isUnlockRevealDemo(null)).toBe(false);
    expect(parseUnlockRevealDemo(null)).toEqual({ active: false, step: null });
    expect(parseUnlockRevealDemo(new URLSearchParams("demo=unlock-some"))).toEqual({
      active: false,
      step: null,
    });
    expect(parseUnlockRevealDemo(new URLSearchParams("demo=reveal"))).toEqual({
      active: true,
      step: null,
    });
    expect(parseUnlockRevealDemo(new URLSearchParams("demo=reveal&step=burst"))).toEqual({
      active: true,
      step: "burst",
    });
    expect(parseUnlockRevealDemo(new URLSearchParams("demo=reveal&revealStep=card"))).toEqual({
      active: true,
      step: "card",
    });
    expect(parseUnlockRevealStep("added")).toBe("added");
    expect(parseUnlockRevealStep("nope")).toBeNull();
  });

  it("advances burst, then card, then added, and caps at the safety timeout", () => {
    expect(UNLOCK_REVEAL_STEPS).toEqual(["burst", "card", "added"]);
    expect(revealStepAt(0)).toBe("burst");
    expect(revealStepAt(UNLOCK_REVEAL_STEP_AT_MS.card - 1)).toBe("burst");
    expect(revealStepAt(UNLOCK_REVEAL_STEP_AT_MS.card)).toBe("card");
    expect(revealStepAt(UNLOCK_REVEAL_STEP_AT_MS.added)).toBe("added");
    expect(UNLOCK_REVEAL_SAFETY_MS).toBeGreaterThan(UNLOCK_REVEAL_STEP_AT_MS.added);
  });

  it("announces earned cards for a screen reader", () => {
    expect(unlockRevealAnnouncement([])).toBe("");
    expect(unlockRevealAnnouncement([{ title: "Abram" }])).toBe(
      "Added to your collection. You earned Abram.",
    );
    expect(unlockRevealAnnouncement([{ title: "Adam" }, { title: "Eve" }])).toBe(
      "Added to your collection. You earned 2 cards: Adam, Eve.",
    );
  });

  it("picks earnable scene cards, or Abram when there is no scene", () => {
    const adam = getCollectionCard(DEMO_REVEAL_DEFAULT_CARD_ID);
    expect(adam?.id).toBe("char-adam");
    expect(cardsForUnlockRevealDemo("genesis")).toEqual([adam]);
    const people = cardsForUnlockRevealDemo("genesis", "creation-people");
    expect(people.length).toBeGreaterThan(0);
    expect(people.every((card) => isCardUnlockable(card))).toBe(true);
    expect(people.map((card) => card.id)).toContain("char-adam");
    const fall = cardsForUnlockRevealDemo("genesis", "the-fall");
    expect(fall.map((card) => card.id)).toEqual(
      expect.arrayContaining(["moment-the-fruit-is-taken"]),
    );
    expect(fall.map((card) => card.id)).not.toContain("promise-the-first-promise");
    const dayOne = cardsForUnlockRevealDemo("genesis", "creation-light");
    expect(dayOne.map((card) => card.id)).toContain("promise-the-first-promise");
    const flood = cardsForUnlockRevealDemo("genesis", "the-flood");
    expect(flood.map((card) => card.id).sort()).toEqual(["moment-the-flood", "moment-two-by-two"]);
    expect(cardsForUnlockRevealDemo("genesis", "joseph-to-egypt").map((card) => card.id).sort()).toEqual(["char-joseph", "moment-joseph-to-egypt"]);
    expect(cardsForUnlockRevealDemo("genesis", "joseph-in-prison").map((card) => card.id)).toEqual([
      "moment-cupbearer-and-baker",
    ]);
    // Unknown later-arc scenes still fall back to Adam.
    expect(cardsForUnlockRevealDemo("genesis", "moses-in-midian")).toEqual([adam]);
  });
});

describe("unlock reveal wiring", () => {
  const component = read("src/components/collection/UnlockReveal.tsx");
  const css = read("src/app/globals.css");
  const scene = read("src/components/collection/SceneCompletion.tsx");
  const collection = read("src/components/collection/CollectionClient.tsx");
  const hook = read("src/components/collection/useCollectionProgress.ts");

  it("is a focus-trapped accessible dialog with live announcement and close controls", () => {
    expect(component).toContain('role="dialog"');
    expect(component).toContain('aria-modal="true"');
    expect(component).toContain('aria-live="polite"');
    expect(component).toContain('aria-label="Close"');
    expect(component).toContain('data-testid="unlock-reveal-close"');
    expect(component).toContain('Escape');
    expect(component).toContain("trapTabKey");
    expect(component).toContain("View My Album");
    expect(component).toContain("Done");
    expect(component).toMatch(/Added to your collection/);
    expect(component).not.toMatch(/new Audio|HTMLAudioElement|autoPlay|autoplay/);
    expect(scene).not.toMatch(/new Audio|autoPlay/);
  });

  it("hooks the overlay into scene finish and the ?demo=reveal trigger", () => {
    expect(scene).toContain("pba:scene-may-finish");
    expect(scene).toContain("deferUntilNarrationIdle");
    expect(scene).toContain("UnlockReveal");
    expect(scene).toContain("cardsForUnlockRevealDemo");
    expect(scene).toContain("revealDemo");
    expect(collection).toContain("UnlockReveal");
    expect(collection).toContain("revealDemo.active");
    expect(hook).toContain("parseUnlockRevealDemo");
  });

  it("keeps the final overlay visible if animation never runs, and drops bursts when motion is reduced", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toMatch(/unlock-reveal-burst[\s\S]*display: none/);
    expect(css).toContain("unlock-fade-only");
    expect(css).toContain(".unlock-reveal.is-animated");
    expect(css).toContain("unlock-card-enter");
    expect(css).toContain("unlock-banner-unfurl");
    expect(css).toContain("unlock-seal-stamp");
    expect(css).toContain(".unlock-reveal.is-frozen[data-step=\"burst\"]");
    expect(css).toMatch(/@media \(max-width: 430px\)/);
    // Default (no .is-animated) must not hide the dialog itself.
    expect(css).not.toMatch(/\.unlock-reveal \{[^}]*opacity:\s*0/);
  });


  it("keeps five earned cards visible or scrollable, with persist-before-close controls", () => {
    expect(cardsForScene("abram-called", "genesis").length).toBe(5);
    expect(component).toMatch(/cards earned/);
    expect(component).toContain("persistUnlockedCards");
    expect(component).toContain("persistAndClose");
    expect(component).toContain("View My Album");
    expect(component).toContain("Done");
    expect(component).toContain('data-testid="unlock-continue"');
    expect(component).toContain("event.target === event.currentTarget");
    expect(css).toContain("scroll-snap-type: x mandatory");
    expect(css).toContain("scroll-snap-align: center");
    expect(css).toMatch(/@media \(min-width: 900px\)[\s\S]*flex-wrap: wrap/);
    expect(css).not.toMatch(/@media \(max-width: 430px\)[\s\S]*unlock-reveal-row \{ grid-template-columns: minmax\(150px, 180px\)/);
    expect(css).toMatch(/\.unlock-reveal-close \{[^}]*min-height: 48px/);
    expect(css).toMatch(/max-height: calc\(100dvh - 24px\)/);
  });
});
