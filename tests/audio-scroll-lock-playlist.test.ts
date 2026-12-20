import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("card unlock reveal never locks scroll invisibly", () => {
  const src = read("src/components/collection/UnlockReveal.tsx");
  it("renders the reveal through a portal on document.body", () => {
    expect(src).toContain('import { createPortal } from "react-dom"');
    expect(src).toContain("createPortal(");
    expect(src).toContain("document.body,");
  });
  it("still restores the previous body overflow when it closes", () => {
    expect(src).toContain('document.body.style.overflow = "hidden"');
    expect(src).toContain("document.body.style.overflow = overflow");
  });
  it("the Meet Jesus rail keeps the scene completion inside the collapsed More disclosure (why the portal matters)", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    expect(page).toMatch(/<MeetJesusMore>[\s\S]*<SceneCompletion/);
  });
});

describe("playlist listened indicators", () => {
  it("Meet Jesus intro playlist and in-rail playlist drawer use the listened-aware list", () => {
    expect(read("src/app/meet-jesus/page.tsx")).toContain("<ListenedPlaylist");
    expect(read("src/components/MeetJesusRail.tsx")).toContain("<ListenedPlaylist");
  });
  it("reads the on-device listening history and shows a Listened pill and progress count", () => {
    const src = read("src/components/PlaylistListened.tsx");
    expect(src).toContain("readListening()");
    expect(src).toContain("LISTENING_EVENT");
    expect(src).toContain("Listened");
    expect(src).toContain("of {total} listened");
    expect(src).toContain("completed === true");
  });
  it("reading plan day lists mark days whose narration was listened through", () => {
    expect(read("src/components/plans/PlanDetail.tsx")).toContain("<PlanDayListened");
  });
});

describe("bottom-of-passage navigation", () => {
  const rail = read("src/components/MeetJesusRail.tsx");
  it("every rail scene offers Back to Jesus playlist and Home at the bottom", () => {
    expect(rail).toContain('data-testid="rail-back-to-playlist"');
    expect(rail).toContain('data-testid="rail-footer-home"');
    expect(rail).toContain('data-testid="rail-prev"');
    expect(rail).toContain('data-testid="rail-next"');
  });
  it("the final rail scene (The Empty Tomb) is a completion moment with playlist, Home and full chapter links", () => {
    expect(rail).toContain('data-testid="rail-complete-playlist"');
    expect(rail).toContain('data-testid="rail-complete-home"');
    expect(rail).toContain('data-testid="rail-complete-chapter"');
  });
  it("regular scene pages also get bottom Previous / Next and Home links", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    expect(page).toContain("<SceneBottomLinks");
    const links = read("src/components/SceneBottomLinks.tsx");
    expect(links).toContain('data-testid="scene-bottom-home"');
  });
});
