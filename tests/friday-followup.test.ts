import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import johnTeaching from "@/data/scene-teaching/john.json";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Friday follow-up fixes", () => {
  it("uses exact BSB quotes of Jesus in the three Why it matters lines", () => {
    const scenes = johnTeaching.scenes as Record<string, { whyItMatters: string }>;
    expect(scenes["writing-in-the-dust"].whyItMatters).toContain(
      "Then neither do I condemn you,” Jesus declared. “Now go and sin no more.",
    );
    expect(scenes["the-way-the-truth-and-the-life"].whyItMatters).toContain(
      "I am the way and the truth and the life. No one comes to the Father except through Me.",
    );
    expect(scenes["behold-the-man"].whyItMatters).toContain(
      "You would have no authority over Me if it were not given to you from above.",
    );
  });

  it("gives glance overlay cards a definite width so they cannot collapse", () => {
    const css = src("src/app/friday-fixes.css");
    expect(css).toMatch(/\.glance-overlay-card-list li\s*\{[^}]*width:\s*min\(260px, 86vw\)/);
  });

  it("shows map pin labels by default and reserves is-selected for the open popup", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain('lab.style.visibility = "visible"');
    expect(canvas).not.toContain('lab.style.visibility = "hidden"');
    expect(canvas).toContain("is-selected");
    expect(canvas).toContain("dataset.selected");
  });

  it("removes the book-page timeline strip, era pills, breadcrumbs, and the journal prompt from scene pages", () => {
    expect(src("src/components/book/BookHubClient.tsx")).not.toContain("TimelineStrip");
    expect(src("src/components/book/BookHubClient.tsx")).not.toContain("TimelinePeriodRow");
    expect(src("src/app/book/[slug]/page.tsx")).not.toContain("hub-crumb");
    expect(src("src/app/collection/page.tsx")).not.toContain("hub-crumb");
    expect(src("src/components/ScenePlayer.tsx")).not.toContain("SceneJournalLine");
    expect(src("src/lib/sceneJournal.ts")).toContain("SCENE_JOURNAL_KEY");
  });

  it("portals the image lightbox and uses a corner close control", () => {
    const box = src("src/components/ImageLightbox.tsx");
    expect(box).toContain("createPortal");
    expect(box).toContain("image-lightbox-close");
    expect(src("src/app/friday-fixes.css")).toContain("100dvh");
  });
});
