import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getTopicDetail, searchTopics } from "@/lib/topics/naves";
import { getOpenBibleMeta } from "@/lib/topics/openbible";
import { isLockedTopic } from "@/lib/topics/startHere";

const root = path.resolve(__dirname, "..");

function bsbText(bookName: string, ch: number, v: number): string {
  const name = bookName === "Psalms" ? "Psalm" : bookName;
  const text = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab >= 0 && line.slice(0, tab).trim() === name + " " + ch + ":" + v) return line.slice(tab + 1).trim();
  }
  throw new Error("missing " + bookName + " " + ch + ":" + v);
}

describe("OpenBible.info import checklist", () => {
  it("imports only topic names, references and votes (CC BY 4.0), with no verse text", () => {
    const meta = getOpenBibleMeta() as Record<string, unknown>;
    expect(String(meta.source)).toContain("CC BY 4.0");
    expect(String(meta.imported)).toContain("no verse text");
    const raw = fs.readFileSync(path.join(root, "data/openbible-topics.json"), "utf8");
    const ds = JSON.parse(raw) as { topics: { refs: Record<string, unknown>[] }[] };
    for (const t of ds.topics.slice(0, 500)) {
      for (const ref of t.refs) expect(Object.keys(ref).every((k) => ["b", "c", "vs", "ve", "votes"].includes(k))).toBe(true);
    }
  });

  it("shows one top layer of 5-8 high-vote Key verses on ordinary topics, with no vote counts exposed", () => {
    for (const slug of ["prayer", "courage", "faith", "love", "peace", "wisdom"]) {
      const d = getTopicDetail(slug)!;
      expect(d.topLayer).toBeDefined();
      expect(d.topLayer!.kind).toBe("openbible");
      expect(d.topLayer!.refs.length).toBeGreaterThanOrEqual(5);
      expect(d.topLayer!.refs.length).toBeLessThanOrEqual(8);
      expect(d.startHere).toBeUndefined();
      expect(JSON.stringify(d.topLayer)).not.toMatch(/votes/i);
    }
  });

  it("deduplicates Key verses against the Nave's index below when possible", () => {
    const d = getTopicDetail("courage")!;
    const naves = d.subtopics.flatMap((s) => s.refs.map((v) => v.bookSlug + ":" + v.ref.c + ":" + (v.ref.vs ?? 0)));
    const dup = d.topLayer!.refs.filter((v) => naves.includes(v.bookSlug + ":" + v.ref.c + ":" + (v.ref.vs ?? 0)));
    expect(dup.length).toBeLessThan(d.topLayer!.refs.length);
  });

  it("renders Key verses from the repo's own BSB text", () => {
    const d = getTopicDetail("prayer")!;
    for (const v of d.topLayer!.refs) {
      const vs = v.ref.vs!;
      const ve = Math.min(v.ref.ve ?? vs, vs + 50);
      const parts: string[] = [];
      for (let x = vs; x <= ve; x++) parts.push(bsbText(v.bookName, v.ref.c, x));
      expect(v.text).toBe(parts.join(" "));
    }
  });
});

describe("Sensitive / crisis topic lock", () => {
  it("recognises locked topics", () => {
    for (const s of ["suicide", "self-harm", "abuse", "depression", "grief", "despair", "anxiety", "fear", "forgiveness"]) {
      expect(isLockedTopic(s)).toBe(true);
    }
    expect(isLockedTopic("prayer")).toBe(false);
  });

  it("never lets crowdsourced votes choose the top verses on locked topics", () => {
    for (const s of ["grief", "fear", "anxiety", "despair", "despondency", "forgiveness", "depression", "abuse", "suicide"]) {
      const d = getTopicDetail(s)!;
      expect(d.locked).toBe(true);
      if (d.topLayer) expect(d.topLayer.kind).toBe("curated");
    }
    expect(getTopicDetail("grief")!.topLayer!.refs.map((v) => v.label)).toContain("Psalms 34:18");
    expect(getTopicDetail("depression")!.topLayer!.refs.length).toBeGreaterThanOrEqual(3);
  });

  it("keeps the 988/911 crisis flag on suicide and self-harm topics", () => {
    expect(getTopicDetail("suicide")!.crisis).toBe(true);
    expect(getTopicDetail("self-harm")!.crisis).toBe(true);
  });
});

describe("Modern everyday subject coverage", () => {
  it("finds modern OpenBible subjects in topic search", () => {
    for (const q of ["loneliness", "depression", "stress", "addiction", "burnout"]) {
      const hits = searchTopics(q, 6);
      expect(hits.length).toBeGreaterThan(0);
      const d = getTopicDetail(hits[0]!.slug);
      expect(d).not.toBeNull();
      expect(d!.topLayer).toBeDefined();
    }
  });

  it("opens modern subjects with Key verses and related Nave's topics", () => {
    const d = getTopicDetail("loneliness")!;
    expect(d.openBibleOnly).toBe(true);
    expect(d.topLayer!.refs.length).toBeGreaterThanOrEqual(5);
    expect(d.seeAlso.length).toBeGreaterThan(0);
  });
});
