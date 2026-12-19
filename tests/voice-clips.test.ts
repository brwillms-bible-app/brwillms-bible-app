import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canonicalRole, resolveVoice, voiceRoles } from "@/lib/speech/voices";
import { clipFiles, readClips, rel } from "./helpers/voiceSources";

/**
 * Each recorded clip's voiceId must equal the default voice its speaker resolves to now
 * (env overrides cleared so the check is about the repo, not a machine).
 */
const ROGER = voiceRoles.narrator.defaultVoiceId;

/**
 * Six-voice cast re-record (Barry, Dec 12, 2026; done Dec 18, 2026): the 11 john_baptist clips that
 * had been recorded in Roger's voice, and the crowd, pilate, martha, mary_magdalene and mary clips
 * recorded before those roles got their cast voice, were re-recorded in their resolved cast voices
 * (Will for men and groups, Bella for women). Nothing is pending, so both lists are empty.
 * Key: sceneId#segmentIndex in src/data/john-segment-audio.json. Do not add to this list to silence a
 * new mismatch: fix the speaker id or the role instead.
 */
const KNOWN_PENDING_RERECORD = new Set<string>([]);

const ROLE_ADDED_AFTER_RECORDING: Record<string, number> = {};

const envNames = [...new Set(Object.values(voiceRoles).map((r) => r.voiceEnv))];
beforeEach(() => envNames.forEach((n) => vi.stubEnv(n, "")));
afterEach(() => vi.unstubAllEnvs());

describe("recorded clips use their speaker's resolved voice", () => {
  const mismatches: { file: string; key: string; speaker: string; recorded: string; expected: string }[] = [];
  const clipsBySpeaker: Record<string, number> = {};

  it("every clip matches, apart from the explicit known lists", () => {
    for (const file of clipFiles()) {
      for (const clip of readClips(file)) {
        const resolved = resolveVoice(clip.speaker);
        expect(resolved.ok, `${rel(file)}: no voice for "${clip.speaker}"`).toBe(true);
        if (!resolved.ok) continue;
        clipsBySpeaker[clip.speaker] = (clipsBySpeaker[clip.speaker] ?? 0) + 1;
        if (clip.voiceId !== resolved.voiceId) {
          mismatches.push({ file: rel(file), key: `${clip.sceneId}#${clip.segmentIndex}`, speaker: clip.speaker, recorded: clip.voiceId, expected: resolved.voiceId });
        }
      }
    }
    const unexpected = mismatches.filter((m) => !(KNOWN_PENDING_RERECORD.has(m.key) && canonicalRole(m.speaker) === "john_the_baptist") && !(m.speaker in ROLE_ADDED_AFTER_RECORDING));
    const lines = unexpected.map(
      (m) => `${m.file}: clip ${m.key} speaker "${m.speaker}" was recorded with voice ${m.recorded} but resolves to ${m.expected} (role "${canonicalRole(m.speaker)}").`,
    );
    expect(lines, lines.join("\n")).toEqual([]);
  });

  it("the pending re-record list is exact, and those clips are the narrator's voice", () => {
    const pending = mismatches.filter((m) => canonicalRole(m.speaker) === "john_the_baptist");
    expect(new Set(pending.map((m) => m.key))).toEqual(KNOWN_PENDING_RERECORD);
    expect(pending.every((m) => m.recorded === ROGER)).toBe(true);
    expect(resolveVoice("john_baptist")).toMatchObject({ ok: true, voiceId: voiceRoles.john_the_baptist.defaultVoiceId });
  });

  it("the roles-added-after-recording counts are exact and all recorded in Roger", () => {
    for (const [speaker, count] of Object.entries(ROLE_ADDED_AFTER_RECORDING)) {
      const these = mismatches.filter((m) => m.speaker === speaker);
      expect(these.length, `${speaker}: mismatch count changed`).toBe(count);
      expect(these.every((m) => m.recorded === ROGER), `${speaker}: expected all in Roger`).toBe(true);
    }
  });
});
