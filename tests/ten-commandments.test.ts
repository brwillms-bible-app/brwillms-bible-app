import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  COMMANDMENTS,
  NUMBERING_NOTE,
  PREFACE_EXODUS,
  SINAI_CHAPTER,
  SINAI_SCENE_ID,
  TEN_COMMANDMENTS_PATH,
  commandmentText,
  deuteronomyHref,
  deuteronomyRef,
  exodusHref,
  exodusRef,
  exodus20Text,
  hasTenCommandments,
  prefaceText,
  tenCommandmentsUnlocked,
} from "@/lib/tenCommandments";
import { navSectionForPath } from "@/lib/navSections";
import { groupForHash } from "@/lib/bookLanding";
import exodusScenes from "@/data/ot-scenes/exodus.json";
import { getBookIndex, scenesInStoryOrder } from "@/lib/books";
import { TenCommandmentsSet, LockedPanel } from "@/components/commandments/TenCommandmentsSet";
import { CommandmentsShelf } from "@/components/commandments/CommandmentsShelf";
import { CommandmentsGroupBody } from "@/components/commandments/CommandmentsGroupBody";
import { LandingChecklist } from "@/components/book/landing/LandingChecklist";
import { personRowsForBook } from "@/lib/personProfile";

const root = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

/** Independent copy of the official BSB, one "Book C:V<TAB>text" per line. */
function officialVerse(ref: string): string {
  const source = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8");
  const line = source.split("\n").find((l) => l.startsWith(ref + "\t"));
  if (!line) throw new Error("not in official BSB: " + ref);
  return line.slice(ref.length + 1).trim();
}
function officialRange(book: string, chapter: number, from: number, to: number): string {
  const out: string[] = [];
  for (let v = from; v <= to; v++) out.push(officialVerse(book + " " + chapter + ":" + v));
  return out.join(" ");
}

const SCENE_IDS: string[] = (exodusScenes as { scenes: { id: string }[] }).scenes.map((s) => s.id);
const sinaiAt = SCENE_IDS.indexOf(SINAI_SCENE_ID);

describe("Ten Commandments: unlock rule (reaching Sinai)", () => {
  it("anchors to the real At Mount Sinai scene (Exodus 19)", () => {
    expect(sinaiAt).toBeGreaterThan(0);
    const scene = (exodusScenes as { scenes: { id: string; passage: string }[] }).scenes[sinaiAt];
    expect(scene.passage).toBe("Exodus 19:1-25");
    expect(SINAI_CHAPTER).toBe(19);
  });

  it("starts locked with no progress", () => {
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: [] })).toBe(false);
  });

  it("stays locked for every Exodus scene before Sinai", () => {
    for (const id of SCENE_IDS.slice(0, sinaiAt)) {
      expect(tenCommandmentsUnlocked({ completedSceneIds: [id], completedChapterKeys: [] }), id).toBe(false);
    }
    expect(tenCommandmentsUnlocked({ completedSceneIds: SCENE_IDS.slice(0, sinaiAt), completedChapterKeys: [] })).toBe(false);
  });

  it("opens when the At Mount Sinai scene is finished", () => {
    expect(tenCommandmentsUnlocked({ completedSceneIds: [SINAI_SCENE_ID], completedChapterKeys: [] })).toBe(true);
  });

  it("opens for any later Exodus scene (the reader got past Sinai another way)", () => {
    expect(tenCommandmentsUnlocked({ completedSceneIds: ["exodus-the-ten-commandments"], completedChapterKeys: [] })).toBe(true);
    expect(tenCommandmentsUnlocked({ completedSceneIds: [SCENE_IDS[SCENE_IDS.length - 1]], completedChapterKeys: [] })).toBe(true);
  });

  it("ignores scenes from other books", () => {
    const others = ["creation-light", "ruths-vow", "come-and-see", "exodus-not-a-scene", "deuteronomy-the-ten-commandments-retold"];
    expect(tenCommandmentsUnlocked({ completedSceneIds: others, completedChapterKeys: [] })).toBe(false);
  });

  it("opens when Exodus 19 (or later) is finished in the chapter reader", () => {
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: ["exodus:18"] })).toBe(false);
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: ["exodus:19"] })).toBe(true);
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: ["exodus:20"] })).toBe(true);
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: ["exodus:40"] })).toBe(true);
  });

  it("does not open for the same chapter number in another book, or a malformed key", () => {
    expect(tenCommandmentsUnlocked({ completedSceneIds: [], completedChapterKeys: ["genesis:19", "luke:24", "deuteronomy:5", "exodus:", "xexodus:19", "exodus:19x"] })).toBe(false);
  });

  it("only the Exodus dashboard gets the set", () => {
    expect(hasTenCommandments("exodus")).toBe(true);
    for (const slug of ["genesis", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john", "", null, undefined]) {
      expect(hasTenCommandments(slug as string | null | undefined)).toBe(false);
    }
  });
});

describe("Ten Commandments: content", () => {
  it("has exactly ten commandments, numbered 1 to 10, with titles and notes", () => {
    expect(COMMANDMENTS).toHaveLength(10);
    COMMANDMENTS.forEach((c, i) => {
      expect(c.number).toBe(i + 1);
      expect(c.title.length).toBeGreaterThan(2);
      expect(c.plain.length).toBeGreaterThan(20);
    });
    expect(new Set(COMMANDMENTS.map((c) => c.roman)).size).toBe(10);
    expect(new Set(COMMANDMENTS.map((c) => c.title)).size).toBe(10);
  });

  it("covers Exodus 20:3-17 once each, in order, after the 20:1-2 preface", () => {
    expect(PREFACE_EXODUS).toEqual([1, 2]);
    let next = 3;
    for (const c of COMMANDMENTS) {
      expect(c.exodus[0], exodusRef(c)).toBe(next);
      expect(c.exodus[1]).toBeGreaterThanOrEqual(c.exodus[0]);
      next = c.exodus[1] + 1;
    }
    expect(next).toBe(18);
  });

  it("covers Deuteronomy 5:7-21 once each, in order", () => {
    let next = 7;
    for (const c of COMMANDMENTS) {
      expect(c.deuteronomy[0], deuteronomyRef(c)).toBe(next);
      next = c.deuteronomy[1] + 1;
    }
    expect(next).toBe(22);
  });

  it("uses the BSB text exactly: bundled pack, the source fixture and the official file all agree", () => {
    const fixture = fs.readFileSync(path.join(root, "tests/fixtures/bsb-exodus-source.tsv"), "utf8").split("\n");
    const fixtureVerse = (v: number) => {
      const line = fixture.find((l) => l.startsWith("Exodus 20:" + v + "\t"));
      if (!line) throw new Error("fixture missing Exodus 20:" + v);
      return line.slice(("Exodus 20:" + v + "\t").length).trim();
    };
    for (const c of COMMANDMENTS) {
      const expected: string[] = [];
      for (let v = c.exodus[0]; v <= c.exodus[1]; v++) expected.push(fixtureVerse(v));
      expect(commandmentText(c), exodusRef(c)).toBe(expected.join(" "));
      expect(commandmentText(c), exodusRef(c)).toBe(officialRange("Exodus", 20, c.exodus[0], c.exodus[1]));
    }
    expect(prefaceText()).toBe(officialRange("Exodus", 20, 1, 2));
  });

  it("spot-checks the words people know, so a data slip cannot hide", () => {
    expect(commandmentText(COMMANDMENTS[0])).toBe("You shall have no other gods before Me.");
    expect(commandmentText(COMMANDMENTS[5])).toBe("You shall not murder.");
    expect(commandmentText(COMMANDMENTS[6])).toBe("You shall not commit adultery.");
    expect(commandmentText(COMMANDMENTS[7])).toBe("You shall not steal.");
    expect(commandmentText(COMMANDMENTS[8])).toBe("You shall not bear false witness against your neighbor.");
    expect(commandmentText(COMMANDMENTS[3]).startsWith("Remember the Sabbath day by keeping it holy.")).toBe(true);
    expect(commandmentText(COMMANDMENTS[9]).startsWith("You shall not covet your neighbor")).toBe(true);
    expect(prefaceText().startsWith("And God spoke all these words:")).toBe(true);
    expect(exodus20Text([3, 3])).toBe(commandmentText(COMMANDMENTS[0]));
  });

  it("Deuteronomy 5 parallels line up with the real BSB text", () => {
    // Commandments 1, 3, 6, 7, 8, 9 are word for word the same in Deuteronomy 5 (the others differ in wording).
    for (const n of [1, 3, 6, 7, 8, 9]) {
      const c = COMMANDMENTS[n - 1];
      expect(officialRange("Deuteronomy", 5, c.deuteronomy[0], c.deuteronomy[1]), deuteronomyRef(c)).toBe(commandmentText(c));
    }
    expect(officialVerse("Deuteronomy 5:12")).toMatch(/^Observe the Sabbath day/);
    expect(officialVerse("Deuteronomy 5:16")).toMatch(/^Honor your father and your mother/);
    expect(officialVerse("Deuteronomy 5:21")).toMatch(/^You shall not covet your neighbor’s wife/);
  });

  it("links to real chapter-reader routes with a verse anchor", () => {
    for (const c of COMMANDMENTS) {
      expect(exodusHref(c)).toBe("/book/exodus/20#v" + c.exodus[0]);
      expect(deuteronomyHref(c)).toBe("/book/deuteronomy/5#v" + c.deuteronomy[0]);
    }
    expect(fs.existsSync(path.join(root, "src/app/book/[slug]/[chapter]/page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(root, "src/app/ten-commandments/page.tsx"))).toBe(true);
  });

  it("never draws a figure of God: typographic only, no images, no art files", () => {
    const files = [
      "src/components/commandments/TenCommandmentsSet.tsx",
      "src/components/commandments/CommandmentsShelf.tsx",
      "src/components/commandments/CommandmentsGroupBody.tsx",
      "src/components/commandments/CommandmentsSceneNote.tsx",
      "src/app/ten-commandments/page.tsx",
    ];
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/<img|next\/image|\.jpg|\.png|\.webp/);
    }
    const css = read("src/app/ten-commandments.css");
    expect(css).not.toMatch(/url\(/);
    expect(css).toMatch(/light, cloud and fire/);
  });

  it("keeps CSS colors inside the app palette (parchment, teal, sage, rust, gold)", () => {
    const css = read("src/app/ten-commandments.css");
    const hexes = new Set((css.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((h) => h.toLowerCase()));
    const allowed = new Set([
      "#c9a24a", "#2f6f6a", "#7d8f6c", "#9bb08e", "#9dc0be", "#a5502e", "#f6d77a", "#f2e2c1", "#e0c9a0",
      "#efe0bd", "#e6d5b0", "#e2c58f", "#1c1610", "#221a12", "#2a1f14",
    ]);
    for (const h of hexes) expect(allowed.has(h), h).toBe(true);
  });

  it("sets 44px minimum tap targets on every control", () => {
    const css = read("src/app/ten-commandments.css");
    for (const sel of [".cmd-ref-link", ".cmd-plain summary", ".cmd-btn", ".cmd-mini-link", ".cmd-open-link", ".cmd-back-links a"]) {
      const block = css.split("}").find((b) => b.includes(sel + " {") || b.includes(sel + "\n{") || b.trim().startsWith(sel + " {"));
      expect(block, sel).toBeTruthy();
      const m = /min-height:\s*(\d+)px/.exec(block as string);
      expect(Number(m?.[1] ?? 0), sel).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("Ten Commandments: rendering", () => {
  const noop = () => {};

  it("locked: shows the unlock note, a link to Sinai and ten face-down cards with no Scripture", () => {
    const html = renderToStaticMarkup(createElement(TenCommandmentsSet, { forceState: "locked" }));
    expect(html).toContain('data-state="locked"');
    expect(html).toContain("Reach Mount Sinai to open the Ten Commandments");
    expect(html).toContain('href="/scene/exodus-at-mount-sinai"');
    expect((html.match(/data-testid="commandment-locked-/g) ?? []).length).toBe(10);
    expect(html).not.toContain("You shall not murder");
    expect(html).not.toContain("And God spoke all these words");
    expect(html).not.toContain('data-testid="commandments-preface"');
  });

  it("unlocked: preface, ten cards, each with its BSB words, both references and a note", () => {
    const html = renderToStaticMarkup(createElement(TenCommandmentsSet, { forceState: "unlocked", preface: prefaceText(), texts: COMMANDMENTS.map(commandmentText) }));
    expect(html).toContain('data-state="unlocked"');
    expect(html).toContain('data-testid="commandments-preface"');
    expect((html.match(/data-testid="commandment-\d+"/g) ?? []).length).toBe(10);
    expect(html).not.toContain("commandment-locked-");
    const decoded = html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    for (const c of COMMANDMENTS) {
      expect(decoded, exodusRef(c)).toContain(commandmentText(c));
      expect(html).toContain('href="' + exodusHref(c) + '"');
      expect(html).toContain('href="' + deuteronomyHref(c) + '"');
      expect(html).toContain(exodusRef(c));
      expect(html).toContain(deuteronomyRef(c));
      expect(html).toContain('id="commandment-' + c.number + '"');
    }
    expect(decoded).toContain(prefaceText());
    expect(html).toContain("not Scripture");
    expect(decoded).toContain(NUMBERING_NOTE);
  });

  it("the locked panel can be compact for the dashboard", () => {
    const full = renderToStaticMarkup(createElement(LockedPanel, {}));
    const compact = renderToStaticMarkup(createElement(LockedPanel, { compact: true }));
    expect(full).toContain("Exodus 20 is open to read any time");
    expect(compact).not.toContain("Exodus 20 is open to read any time");
    expect(compact).toContain('data-testid="commandments-go-sinai"');
  });

  it("My Album shelf: named, collapsed by default state is controlled by the parent", () => {
    const closed = renderToStaticMarkup(createElement(CommandmentsShelf, { open: false, onToggle: noop }));
    expect(closed).toContain("The Ten Commandments");
    expect(closed).toContain('data-testid="collection-ten-commandments"');
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).toContain("hidden");
    const open = renderToStaticMarkup(createElement(CommandmentsShelf, { open: true, onToggle: noop }));
    expect(open).toContain('aria-expanded="true"');
  });

  it("Exodus dashboard group body: locked shows the note; open lists ten links to the page", () => {
    const locked = renderToStaticMarkup(createElement(CommandmentsGroupBody, { unlocked: false, ready: true }));
    expect(locked).toContain('data-testid="commandments-locked"');
    const open = renderToStaticMarkup(createElement(CommandmentsGroupBody, { unlocked: true, ready: true }));
    expect((open.match(/data-testid="landing-commandment-\d+"/g) ?? []).length).toBe(10);
    expect(open).toContain('href="' + TEN_COMMANDMENTS_PATH + '#commandment-1"');
    expect(open).toContain('data-testid="landing-commandments-open-page"');
  });

  function landing(commandments: boolean | undefined) {
    const book = getBookIndex("exodus")!;
    const scenes = scenesInStoryOrder(book);
    return renderToStaticMarkup(
      createElement(LandingChecklist, {
        slug: "exodus",
        bookName: "Exodus",
        chapters: [{ n: 1, verses: 22 }],
        sections: { scenes: true, people: true, maps: true, timeline: true, quiz: false },
        scenes: scenes.map((s) => ({ id: s.id, title: s.title, reference: s.reference, thumbnail: s.thumbnail, status: s.status })),
        people: [],
        personRows: personRowsForBook("exodus", []),
        mapIds: [],
        mapsMeta: "",
        mapsContent: null,
        timelineMeta: "",
        timelineContent: null,
        quiz: null,
        commandments,
      }),
    );
  }

  it("Exodus dashboard gets a Ten Commandments group; books without it do not", () => {
    const withSet = landing(true);
    expect(withSet).toContain('data-testid="landing-group-commandments"');
    expect(withSet).toContain("The Ten Commandments");
    expect(withSet).toContain("opens when you reach Mount Sinai");
    expect(withSet).toContain("Everything is open. You can pick any path first.");
    expect(landing(undefined)).not.toContain("landing-group-commandments");
    expect(landing(false)).not.toContain("landing-group-commandments");
  });

  it("BookLanding passes the flag only for Exodus", () => {
    const src = read("src/components/book/landing/BookLanding.tsx");
    expect(src).toContain("commandments={hasTenCommandments(book.slug)}");
  });
});

describe("Ten Commandments: wiring", () => {
  it("sits in My Album right after the Exodus shelf", () => {
    const src = read("src/components/collection/CollectionClient.tsx");
    expect(src).toContain("<CommandmentsShelf");
    expect(src).toMatch(/group\.slug === "exodus"/);
  });

  it("the scene completion block links to the set once it is open", () => {
    expect(read("src/components/collection/SceneCompletion.tsx")).toContain("<CommandmentsSceneNote");
  });

  it("highlights Home in the top bar (it is part of reading Exodus) and opens the dashboard group from a hash", () => {
    expect(navSectionForPath("/ten-commandments")).toBe("scenes");
    expect(navSectionForPath("/ten-commandments/")).toBe("scenes");
    expect(groupForHash("#ten-commandments")).toBe("commandments");
    expect(groupForHash("commandments")).toBe("commandments");
  });

  it("does not add cards to the album counts (the set opens as one and is counted on its own shelf)", () => {
    const cards = JSON.parse(read("src/data/cards/exodus.json")).cards as { id: string }[];
    expect(cards.some((c) => /ten-commandments-\d|commandment-\d/.test(c.id))).toBe(false);
  });
});
