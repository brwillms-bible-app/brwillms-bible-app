import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Performance fix #1 (perf review 2026-12-12): the client components mounted by the root layout must not
 * reach bundled JSON data (BSB text, audio.json, narration scripts, translations...). Walks static imports
 * only, the same way the bundler does, and stops at dynamic import() boundaries.
 */
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");

function resolve(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const ext of ["", ".ts", ".tsx", ".js", ".mjs", ".json", "/index.ts", "/index.tsx"]) {
    const p = base + ext;
    if (existsSync(p) && statSync(p).isFile()) return p;
  }
  return null;
}

const IMPORT_RE =
  /(?:^|\n)\s*(import|export)\s+(type\s+)?([^;'"]*?)\s*from\s*["']([^"']+)["']|(?:^|\n)\s*import\s*["']([^"']+)["']/g;

function staticImports(file: string): string[] {
  if (/\.(json|css)$/.test(file)) return [];
  const txt = readFileSync(file, "utf8");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = IMPORT_RE.exec(txt))) {
    if (m[2]) continue;
    const clause = m[3]?.trim() ?? "";
    if (/^\{[^}]*\}$/.test(clause) && clause.replace(/[{}]/g, "").split(",").every((s) => !s.trim() || s.trim().startsWith("type "))) continue;
    const r = resolve(file, m[4] ?? m[5]);
    if (r) out.push(r);
  }
  return out;
}

function reachable(entry: string): { files: Set<string>; parent: Map<string, string | null> } {
  const parent = new Map<string, string | null>();
  const stack: Array<[string, string | null]> = [[entry, null]];
  while (stack.length) {
    const [f, p] = stack.pop()!;
    if (parent.has(f)) continue;
    parent.set(f, p);
    for (const n of staticImports(f)) stack.push([n, f]);
  }
  return { files: new Set(parent.keys()), parent };
}

function chainTo(parent: Map<string, string | null>, file: string): string {
  const chain: string[] = [];
  let f: string | null | undefined = file;
  while (f) {
    chain.push(path.relative(SRC, f));
    f = parent.get(f);
  }
  return chain.reverse().join(" -> ");
}

const LAYOUT_CLIENT_COMPONENTS = [
  "components/analytics/AnalyticsRoot.tsx",
  "components/SettingsMenu.tsx",
  "components/ResetToast.tsx",
  "components/ReviewTour.tsx",
  "components/SetPalette.tsx",
  "components/book/WalkingThrough.tsx",
  "components/book/BookSwitcher.tsx",
  "components/MainNav.tsx",
  "components/FloatingPlayControl.tsx",
  "components/ApplySettingsClient.tsx",
];

describe("layout client components are data-free", () => {
  for (const rel of LAYOUT_CLIENT_COMPONENTS) {
    it(`${rel} does not statically import any JSON data`, () => {
      const { files, parent } = reachable(path.join(SRC, rel));
      const json = [...files].filter((f) => f.endsWith(".json"));
      expect(json.map((f) => chainTo(parent, f))).toEqual([]);
    });
  }
});

describe("reset storage constants match their home modules", () => {
  const reset = readFileSync(path.join(SRC, "lib/resetProgress.ts"), "utf8");
  const home: Record<string, string> = {
    COLLECTION_STORAGE_KEY: "lib/collectionProgressStore.ts",
    COLLECTION_PROGRESS_EVENT: "lib/collectionProgressStore.ts",
    LAST_SCENE_STORAGE_KEY: "lib/continueProgress.ts",
    LAST_SCENE_EVENT: "lib/continueProgress.ts",
    LISTENING_STORAGE_KEY: "lib/listeningProgress.ts",
    LISTENING_EVENT: "lib/listeningProgress.ts",
    READING_PLAN_EVENT: "lib/readingPlans/progress.ts",
    VOTD_STORAGE_KEY: "lib/votdCore.ts",
    REFLECTION_KEY_PREFIX: "lib/reflections.ts",
  };
  for (const [name, file] of Object.entries(home)) {
    it(`${name} in resetProgress.ts equals the one in ${file}`, () => {
      const local = new RegExp(`const ${name} = "([^"]+)"`).exec(reset)?.[1];
      const origin = new RegExp(`export const ${name} = "([^"]+)"`).exec(readFileSync(path.join(SRC, file), "utf8"))?.[1];
      expect(origin).toBeTruthy();
      expect(local).toBe(origin);
    });
  }
});
