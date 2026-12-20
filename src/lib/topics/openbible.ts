import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { NavesRef } from "@/lib/topics/types";

/**
 * OpenBible.info modern relevance layer (CC BY 4.0, filtered/adapted).
 * Imports only topic names, verse references and vote scores. Vote scores are used for ranking only and
 * are never sent to the UI. Verse wording always comes from Emmaus's own BSB text.
 */
interface ObRef extends NavesRef { votes: number }
interface ObTopic { slug: string; title: string; topVotes: number; refs: ObRef[] }
interface ObDataset { meta: Record<string, unknown>; topics: ObTopic[] }

let cache: ObDataset | null = null;
let bySlug: Map<string, ObTopic> | null = null;

function load(): ObDataset {
  if (cache) return cache;
  cache = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/openbible-topics.json"), "utf8")) as ObDataset;
  bySlug = new Map(cache.topics.map((t) => [t.slug, t]));
  return cache;
}

export function openbibleSlugify(q: string): string {
  return q.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Modern everyday words -> OpenBible.info topic slugs. */
export const OPENBIBLE_ALIASES: Record<string, string> = {
  burnout: "weary",
  worn: "weary",
  "burned-out": "weary",
  "burnt-out": "weary",
  exhausted: "tired",
  exhaustion: "weary",
  overwhelmed: "overwhelmed",
  lonely: "loneliness",
  alone: "loneliness",
  depressed: "depression",
  stressed: "stress",
  "self-harm": "self-harm",
};

export function getOpenBibleTopic(slug: string): ObTopic | undefined {
  load();
  const s = openbibleSlugify(slug);
  return bySlug!.get(OPENBIBLE_ALIASES[s] ?? s);
}

export function getOpenBibleMeta() {
  return load().meta;
}

export interface RankedRef extends NavesRef { votes: number }

/** Ranked candidate references (votes kept server-side for ranking only). */
export function rankedOpenBibleRefs(slug: string): RankedRef[] {
  const t = getOpenBibleTopic(slug);
  return t ? t.refs.map((x) => ({ b: x.b, c: x.c, ...(x.vs != null ? { vs: x.vs } : {}), ...(x.ve != null ? { ve: x.ve } : {}), votes: x.votes })) : [];
}

/** Search OpenBible.info topic names for modern subject lookup. Returns slugs/titles only. */
export function searchOpenBibleTopics(query: string, limit = 5): Array<{ slug: string; title: string; refCount: number; aliasOf?: string }> {
  const ds = load();
  const q = openbibleSlugify(query);
  if (q.length < 2) return [];
  const out: Array<{ slug: string; title: string; refCount: number; aliasOf?: string }> = [];
  const alias = OPENBIBLE_ALIASES[q];
  if (alias && bySlug!.get(alias)) {
    const t = bySlug!.get(alias)!;
    out.push({ slug: q, title: q.replace(/-/g, " ").replace(/(^|\s)([a-z])/g, (_, p, ch) => p + ch.toUpperCase()), refCount: t.refs.length, aliasOf: t.slug });
  }
  const exact = bySlug!.get(q);
  if (exact && !out.some((o) => o.slug === exact.slug)) out.push({ slug: exact.slug, title: exact.title, refCount: exact.refs.length });
  const starts: ObTopic[] = [];
  const contains: ObTopic[] = [];
  for (const t of ds.topics) {
    if (t.slug === q) continue;
    if (t.slug.startsWith(q)) starts.push(t);
    else if (t.slug.includes("-" + q)) contains.push(t);
  }
  const rank = (a: ObTopic, b: ObTopic) => b.topVotes - a.topVotes || a.slug.length - b.slug.length;
  for (const t of [...starts.sort(rank), ...contains.sort(rank)]) {
    if (out.length >= limit) break;
    if (!out.some((o) => o.slug === t.slug)) out.push({ slug: t.slug, title: t.title, refCount: t.refs.length });
  }
  return out.slice(0, limit);
}
