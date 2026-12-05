import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "../..");
const DATA = path.join(ROOT, "src/data");

const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8"));
const jsonFiles = (dir: string) =>
  fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(dir, f));
export const rel = (file: string) => path.relative(ROOT, file);

export interface SpeakerRef {
  id: string;
  file: string;
  /** "speaker" ids must be voiced; "named" ids only name a character (cast, cards, books). */
  kind: "speaker" | "named";
}

interface Segment { speaker: string }
interface Clip { speaker: string; sceneId: string; segmentIndex: number; voiceId: string }

function push(out: SpeakerRef[], ids: Iterable<string | undefined>, file: string, kind: SpeakerRef["kind"]) {
  for (const id of new Set(ids)) if (typeof id === "string" && id) out.push({ id, file: rel(file), kind });
}

export function collectSpeakerRefs(): SpeakerRef[] {
  const out: SpeakerRef[] = [];

  // Narration scripts: scene speaker lists and every segment speaker.
  for (const file of jsonFiles(path.join(DATA, "narration-scripts"))) {
    const scenes = readJson(file).scenes as { speakers?: string[]; segments: Segment[] }[];
    for (const scene of scenes) {
      push(out, scene.speakers ?? [], file, "speaker");
      push(out, scene.segments.map((s) => s.speaker), file, "speaker");
    }
  }

  // src/lib/scenes/narrationScripts.ts names the divine speakers it styles.
  const tsFile = path.join(ROOT, "src/lib/scenes/narrationScripts.ts");
  const divine = /DIVINE_SPEAKERS\s*=\s*\[([^\]]*)\]/.exec(fs.readFileSync(tsFile, "utf8"));
  push(out, (divine?.[1] ?? "").match(/"([a-z_]+)"/g)?.map((s) => s.replace(/"/g, "")) ?? [], tsFile, "speaker");

  // audio.json: scene entries and chapter readings carry per-segment speakers.
  const audioFile = path.join(DATA, "audio.json");
  const audio = readJson(audioFile) as Record<string, { segments?: Segment[] }[]>;
  for (const key of ["entries", "chapters"]) {
    for (const entry of audio[key] ?? []) push(out, (entry.segments ?? []).map((s) => s.speaker), audioFile, "speaker");
  }

  // Recorded clips.
  for (const file of clipFiles()) push(out, (readJson(file).clips as Clip[]).map((c) => c.speaker), file, "speaker");

  // Cast lists, card characterIds, book scene castIds: they name characters.
  for (const file of jsonFiles(path.join(DATA, "cast"))) {
    push(out, (readJson(file).people as { id: string }[]).map((p) => p.id), file, "named");
  }
  for (const file of jsonFiles(path.join(DATA, "cards"))) {
    push(out, (readJson(file).cards as { characterId?: string }[]).map((c) => c.characterId), file, "named");
  }
  for (const file of jsonFiles(path.join(DATA, "books"))) {
    const scenes = (readJson(file).scenes ?? []) as { castIds?: string[] }[];
    push(out, scenes.flatMap((s) => s.castIds ?? []), file, "named");
  }
  return out;
}

export function clipFiles(): string[] {
  return fs
    .readdirSync(DATA)
    .filter((f) => /-segment-audio\.json$|-jesus-audio\.json$/.test(f))
    .sort()
    .map((f) => path.join(DATA, f));
}

export function readClips(file: string): Clip[] {
  return readJson(file).clips as Clip[];
}

export interface AllowlistGroup { id: string; status: string; reason: string; speakers: string[] }
export function readAllowlist(): { groups: AllowlistGroup[]; distinctFrom: Record<string, string> } {
  return readJson(path.join(ROOT, "tests/fixtures/voice-speaker-allowlist.json"));
}

/** Levenshtein-based similarity in [0, 1]. */
export function similarity(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return 1 - dp[a.length][b.length] / Math.max(a.length, b.length, 1);
}

const STOP = new Set(["the", "of", "and"]);
const tokens = (id: string) => id.split(/[_-]/).filter((w) => w && !STOP.has(w));

/** Roles an id looks like (token subset either way, or ≥ 0.8 similar), closest first. */
export function nearRoles(id: string, roles: string[]): string[] {
  const t = new Set(tokens(id));
  return roles
    .filter((r) => {
      const rt = new Set(tokens(r));
      const subset = (x: Set<string>, y: Set<string>) => x.size > 0 && [...x].every((w) => y.has(w));
      return subset(t, rt) || subset(rt, t) || similarity(id, r) >= 0.8;
    })
    .sort((a, b) => similarity(id, b) - similarity(id, a));
}

export function closestRole(id: string, roles: string[]): string {
  return [...roles].sort((a, b) => similarity(id, b) - similarity(id, a))[0] ?? "(none)";
}
