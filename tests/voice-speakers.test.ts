import { describe, expect, it } from "vitest";
import { canonicalRole, voiceAliases, voiceRoles } from "@/lib/speech/voices";
import {
  closestRole,
  collectSpeakerRefs,
  nearRoles,
  readAllowlist,
  type SpeakerRef,
} from "./helpers/voiceSources";

/**
 * Guard against speaker-name drift. A speaker id that is not a role in voices.json would silently
 * be recorded in the narrator's voice (Roger). That is how john_baptist (scripts) vs
 * john_the_baptist (voices.json) put 11 John clips in Roger's voice.
 *
 * Every speaker id must be: a role, an alias in voices.json "aliases", or listed with a reason in
 * tests/fixtures/voice-speaker-allowlist.json (narrator-covered on purpose, or flagged for review).
 */
const roles = Object.keys(voiceRoles);
const aliasKeys = Object.keys(voiceAliases);
const refs = collectSpeakerRefs();
const { groups, distinctFrom } = readAllowlist();
const allowlisted = new Map(groups.flatMap((g) => g.speakers.map((s) => [s, g] as const)));

const isExplicit = (id: string) => roles.includes(id) || aliasKeys.includes(id);

describe("speaker ids resolve to an explicit voice role", () => {
  it("scans scripts, audio data, clips, cast, cards and books", () => {
    const files = new Set(refs.map((r) => r.file));
    for (const needle of [
      "narration-scripts/john.json",
      "narration-scripts/genesis-11-25.json",
      "src/lib/scenes/narrationScripts.ts",
      "src/data/audio.json",
      "john-segment-audio.json",
      "john-jesus-audio.json",
      "cast/john.json",
      "cards/john.json",
      "books/john.json",
    ]) {
      expect([...files].some((f) => f.endsWith(needle)), `${needle} was not scanned`).toBe(true);
    }
  });

  it("every voiced speaker is a role, an alias, or an allowlisted narrator-cover with a reason", () => {
    const problems = new Map<string, SpeakerRef>();
    for (const ref of refs) {
      if (ref.kind !== "speaker" || isExplicit(ref.id) || allowlisted.has(ref.id)) continue;
      if (!problems.has(`${ref.file}|${ref.id}`)) problems.set(`${ref.file}|${ref.id}`, ref);
    }
    const lines = [...problems.values()].map(
      (r) =>
        `${r.file}: speaker "${r.id}" has no role or alias in src/data/voices.json (closest role: "${closestRole(r.id, roles)}"). ` +
        `It would be recorded in the narrator's voice. Add an alias or rename the role, or list it with a reason in tests/fixtures/voice-speaker-allowlist.json.`,
    );
    expect(lines, lines.join("\n")).toEqual([]);
  });

  it("aliases point at real roles and never shadow a role", () => {
    for (const [from, to] of Object.entries(voiceAliases)) {
      expect(roles, `alias "${from}" -> "${to}": target is not a role in voices.json`).toContain(to);
      expect(roles, `alias "${from}" shadows a role of the same name`).not.toContain(from);
    }
    expect(canonicalRole("john_baptist")).toBe("john_the_baptist");
  });

  it("the allowlist is honest: reasons present, no duplicates, nothing stale, nothing that has a role", () => {
    const seen = new Set<string>();
    const known = new Set(refs.map((r) => r.id));
    for (const g of groups) {
      expect(g.reason.length, `group ${g.id} needs a reason`).toBeGreaterThan(20);
      expect(["intentional", "context-dependent", "unreviewed"], `group ${g.id} status`).toContain(g.status);
      for (const s of g.speakers) {
        expect(seen.has(s), `"${s}" is listed in more than one allowlist group`).toBe(false);
        seen.add(s);
        expect(isExplicit(s), `"${s}" now has a role or alias; remove it from group ${g.id}`).toBe(false);
        expect(known.has(s), `"${s}" (group ${g.id}) is not used anywhere; remove the stale entry`).toBe(true);
      }
    }
  });

  it("an id that looks like a role but is not one must say why (catches john_baptist-style drift)", () => {
    const failures: string[] = [];
    const files = new Map<string, string>();
    for (const ref of refs) if (!files.has(ref.id)) files.set(ref.id, ref.file);
    for (const [id, file] of files) {
      if (isExplicit(id)) continue;
      const near = nearRoles(id, roles);
      if (near.length > 0 && !distinctFrom[id]) {
        failures.push(
          `${file}: "${id}" looks like role "${near[0]}" but is not an alias or role. Alias it in voices.json, or add distinctFrom["${id}"] in tests/fixtures/voice-speaker-allowlist.json saying why it is a different character.`,
        );
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("roles that have no voice of their own are known, so they cannot be mistaken for cast voices", () => {
    // A role with no defaultVoiceId and no fallback voice resolves to the narrator (Roger).
    const ROLES_WITHOUT_OWN_VOICE: Record<string, string> = {
      pharaoh:
        "Abram's Pharaoh stays on Roger by design (voices.json). Open question: the Genesis 40-50 scripts also use the speaker id pharaoh for Joseph's Pharaoh, whose cast role is genesis_pharaoh (Harrison Gale).",
    };
    const bare = Object.entries(voiceRoles)
      .filter(([name, cfg]) => name !== "narrator" && !(cfg.defaultVoiceId ?? "").trim())
      .filter(([, cfg]) => cfg.fallbackEnvs.every((env) => env === "ELEVENLABS_VOICE_NARRATOR"))
      .map(([name]) => name)
      .sort();
    expect(bare, `roles with no voice of their own changed; document them in ROLES_WITHOUT_OWN_VOICE`).toEqual(
      Object.keys(ROLES_WITHOUT_OWN_VOICE).sort(),
    );
  });
});
