import { describe, expect, it } from "vitest";
import { meetJesusPlaylistState } from "@/lib/meetJesusStarted";
import { genesisRow, johnRow, showWhatsNext } from "@/lib/afterMeetJesus";

const seven = ["water-into-wine", "the-woman-at-the-well", "feeding-the-five-thousand", "the-good-shepherd", "jesus-washes-feet", "the-crucifixion", "the-empty-tomb"];

describe("Meet Jesus playlist started (Barry, Dec 21, 2026, 10:28 PM)", () => {
  it("is not started for a new visitor or one who only opened the list", () => {
    expect(meetJesusPlaylistState({}).started).toBe(false);
  });
  it("counts opening the first story partway, or hearing part of it", () => {
    expect(meetJesusPlaylistState({ lastScene: { sceneId: "", href: "/book/john/2#v2", at: 1 } }).started).toBe(true);
    expect(meetJesusPlaylistState({ listening: { scenes: { "chapter:john-2": { seconds: 12, completed: false } } } }).started).toBe(true);
    expect(meetJesusPlaylistState({ lastScene: { sceneId: "water-into-wine", href: "/scene/water-into-wine", at: 1 } }).started).toBe(true);
  });
  it("picks the story left partway, else the next unfinished one", () => {
    const part = meetJesusPlaylistState({ lastScene: { href: "/book/john/2#v4", at: 5 } });
    expect(part.currentId).toBe("water-into-wine");
    expect(part.verse).toBe(4);
    const next = meetJesusPlaylistState({ rail: { passed: seven.slice(0, 3) } });
    expect(next.currentId).toBe("the-good-shepherd");
  });
});

describe("What's next card after Meet Jesus", () => {
  const allDone = { rail: { passed: seven } };
  it("shows for a finished reader still in the Meet Jesus chapters, not with a plan or before finishing", () => {
    expect(showWhatsNext({ allDone: true, planActive: false, lastScene: { href: "/book/john/20#v3" }, collection: allDone.rail, listening: null })).toBe(true);
    expect(showWhatsNext({ allDone: true, planActive: false, lastScene: { href: "/book/john/21" }, collection: null, listening: null })).toBe(true);
    expect(showWhatsNext({ allDone: true, planActive: true, lastScene: null, collection: null, listening: null })).toBe(false);
    expect(showWhatsNext({ allDone: false, planActive: false, lastScene: null, collection: null, listening: null })).toBe(false);
  });
  it("goes away once a chapter outside Meet Jesus is opened", () => {
    expect(showWhatsNext({ allDone: true, planActive: false, lastScene: { href: "/book/genesis/1#v1" }, collection: null, listening: null })).toBe(false);
  });
  it("uses start labels, or continue labels when Genesis or John 1 already has progress", () => {
    expect(genesisRow({ collection: null, listening: null, lastScene: null }).label).toBe("Start reading Genesis");
    expect(genesisRow({ collection: { completedChapterKeys: ["genesis:1", "genesis:2"] }, listening: null, lastScene: null })).toEqual({ label: "Continue Genesis 3", href: "/book/genesis/3?from=home#v1" });
    expect(johnRow({ collection: null, listening: null }).label).toBe("Read John from the beginning");
    expect(johnRow({ collection: { completedChapterKeys: ["john:1", "john:2"] }, listening: null })).toEqual({ label: "Continue in John", href: "/book/john/3?from=home#v1" });
  });
});
