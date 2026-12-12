import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { resolveContinueChoice, v1SceneSummaries } from "@/lib/continueProgress";
import { homeContinueView } from "@/lib/homeContinue";
import { bookContinueTarget, readButton } from "@/lib/bookLanding";
import { continueLabel, resumeContinueLabel, resumePlace } from "@/lib/resumeLabel";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const scenes = v1SceneSummaries();
const fallback = scenes[0]!;
const hrefFor = (c: { href?: string; sceneId: string | null }) => c.href ?? `/scene/${c.sceneId}`;

describe("one resume control: Continue <Book> <n> (audit finding 8)", () => {
  it("the header has no Continue tab, and nothing links to the old tab", () => {
    const nav = src("src/components/MainNav.tsx") + src("src/lib/navSections.ts");
    expect(nav).not.toContain('label: "Continue"');
    expect(nav).not.toContain("/book/genesis");
    expect(src("src/components/MainNav.tsx")).not.toContain("continueTabHref");
  });

  it("formats the label as Continue <Book> <n>", () => {
    expect(continueLabel("Genesis", 5)).toBe("Continue Genesis 5");
  });

  it("names the saved place from chapter, plain-text and older scene hrefs", () => {
    expect(resumePlace("/book/genesis/5#v3")).toEqual({ bookName: "Genesis", chapter: 5 });
    expect(resumePlace("/book/ruth/2")).toEqual({ bookName: "Ruth", chapter: 2 });
    expect(resumePlace("/read/psalms/23")).toEqual({ bookName: "Psalms", chapter: 23 });
    expect(resumePlace("/scene/creation-sky-sea-land#v6")).toEqual({ bookName: "Genesis", chapter: 1 });
    expect(resumeContinueLabel("/book/john/6#v35")).toBe("Continue John 6");
  });

  it("Home card: a saved position reads Continue <Book> <n> and resumes there", () => {
    const choice = resolveContinueChoice({
      scenes,
      completedSceneIds: ["creation-light"],
      last: { sceneId: "abram-called", at: Date.now(), verse: 4 },
      lastSceneId: "abram-called",
    });
    const view = homeContinueView(choice, fallback, hrefFor);
    expect(view.ctaLabel).toBe("Continue Genesis 12");
    expect(view.href).toBe("/book/genesis/12#v4");

    const ruth = resolveContinueChoice({ scenes, last: { sceneId: "", at: 1, href: "/book/ruth/2#v7", verse: 7 } });
    expect(homeContinueView(ruth, fallback, hrefFor).ctaLabel).toBe("Continue Ruth 2");
  });

  it("Home card: with no saved position the button says Start reading, not Continue", () => {
    const start = resolveContinueChoice({ scenes });
    const view = homeContinueView(start, fallback, hrefFor);
    expect(start.kind).toBe("start");
    expect(view.ctaLabel).toBe("Start reading");
    expect(view.ctaLabel).not.toMatch(/Continue/);
  });

  it("Home card: between scenes (no saved position) the button does not say Continue", () => {
    const upNext = resolveContinueChoice({ scenes, completedSceneIds: ["creation-light"] });
    expect(upNext.kind).toBe("up-next");
    expect(homeContinueView(upNext, fallback, hrefFor).ctaLabel).not.toMatch(/Continue/);
  });

  it("book hub button: Continue <Book> <n> at the saved place in that book, otherwise Read <Book>", () => {
    const last = { sceneId: "", at: Date.now(), href: "/book/ruth/2#v7", verse: 7 };
    expect(readButton("ruth", "Ruth", bookContinueTarget("ruth", last)).label).toBe("Continue Ruth 2");
    const genesis = { sceneId: "", at: Date.now(), href: "/book/genesis/3#v4", verse: 4 };
    expect(readButton("ruth", "Ruth", bookContinueTarget("ruth", genesis))).toMatchObject({ kind: "read", label: "Read Ruth" });
    expect(readButton("luke", "Luke", null).label).toBe("Read Luke");
  });
});
