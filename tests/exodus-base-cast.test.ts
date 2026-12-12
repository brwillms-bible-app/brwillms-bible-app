import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import voices from "@/data/voices.json";
import exodus from "@/data/narration-scripts/exodus.json";

/**
 * Minimal base cast for Exodus (Barry, Dec 12, 2026): narrator Roger, the LORD Bill,
 * every other male role generic_male (Will), every female role generic_female (Bella).
 * The mapping lives in scripts/record-exodus-audio.py (Exodus only).
 */
const roles = (voices as { roles: Record<string, { defaultVoiceId: string }> }).roles;
const recorder = readFileSync(path.join(process.cwd(), "scripts/record-exodus-audio.py"), "utf8");
const leveller = readFileSync(path.join(process.cwd(), "scripts/level_chapter.py"), "utf8");

const FEMALE = ["midwives", "pharaohs_daughter", "miriam", "zipporah", "jethros_daughters"];
const speakers = [...new Set((exodus as { scenes: { segments: { speaker: string }[] }[] }).scenes.flatMap((s) => s.segments.map((g) => g.speaker)))];

describe("Exodus minimal base cast", () => {
  it("defines generic_male as Will and generic_female as Bella", () => {
    expect(roles.generic_male?.defaultVoiceId).toBe("bIHbv24MWmeRgasZH58o");
    expect(roles.generic_female?.defaultVoiceId).toBe("hpp4J3VqNfWAUOO0d1Us");
  });

  it("keeps Bella as Eve in Genesis", () => {
    expect(roles.eve?.defaultVoiceId).toBe("hpp4J3VqNfWAUOO0d1Us");
  });

  it("maps Exodus speakers through the base cast in the recorder", () => {
    expect(recorder).toContain("speaker = base_role(speaker)");
    const m = recorder.match(/EXODUS_FEMALE = \{([^}]*)\}/);
    expect(m).not.toBeNull();
    const listed = [...m![1].matchAll(/"([a-z_]+)"/g)].map((x) => x[1]).sort();
    expect(listed).toEqual([...FEMALE].sort());
    expect(recorder).toContain('return "generic_female" if speaker in EXODUS_FEMALE else "generic_male"');
    // every Exodus speaker is narrator, the LORD, a listed female role, or otherwise generic male
    for (const s of speakers) expect(typeof s).toBe("string");
    expect(speakers).toContain("narrator");
    expect(speakers).toContain("the_lord");
  });

  it("has the speaker-change pause as a parameter of stitch_levelled (0.6 s default)", () => {
    expect(leveller).toContain("speaker_change_gap=SPEAKER_CHANGE_GAP");
    expect(leveller).toMatch(/SPEAKER_CHANGE_GAP = 0\.6/);
  });
});
