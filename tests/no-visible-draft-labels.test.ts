import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");

function walk(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name === ".next" || ent.name === "data") continue;
      walk(p, acc);
    } else if (/\.(tsx|jsx)$/.test(ent.name)) {
      acc.push(p);
    }
  }
  return acc;
}

/** Attribute names whose values can appear to a user or screen reader. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const DRAFT_WORD = /(^|[^A-Za-z0-9_])draft([^A-Za-z0-9_]|$)/i;

type Hit = { file: string; kind: string; text: string };

function visibleDraftHits(rel: string, src: string): Hit[] {
  const hits: Hit[] = [];
  const stripped = stripComments(src);

  for (const m of stripped.matchAll(/>([^<>{}\n][^<>{}]*)</g)) {
    const text = m[1].replace(/&[a-z]+;/gi, " ").trim();
    if (text && DRAFT_WORD.test(text)) {
      hits.push({ file: rel, kind: "jsx-text", text });
    }
  }

  for (const m of stripped.matchAll(
    /\b(aria-label|aria-description|aria-roledescription|aria-valuetext|aria-placeholder|alt|title|placeholder|label|content)\s*=\s*(?:\{\s*)?(["'`])((?:\\.|[\s\S])*?)\2/gi,
  )) {
    const text = m[3];
    if (DRAFT_WORD.test(text)) {
      hits.push({ file: rel, kind: `attr:${m[1]}`, text });
    }
  }

  // Catch quoted UI phrases in JSX that are not attribute values of non-visible attrs
  // e.g. <> · draft </> already covered by jsx-text; also `{" · draft"}`.
  for (const m of stripped.matchAll(/\{\s*(["'`])((?:\\.|[\s\S])*?)\1\s*\}/g)) {
    const text = m[2];
    if (DRAFT_WORD.test(text)) {
      hits.push({ file: rel, kind: "jsx-expr-string", text });
    }
  }

  return hits;
}

describe("no visible draft labels in the public UI", () => {
  const discuss = fs.readFileSync(path.join(root, "src/components/book/DiscussionPrompts.tsx"), "utf8");

  it("keeps a calm intro and drops every visible draft label in Go Deeper", () => {
    expect(discuss).toContain("These short prompts are for talking about the story. They are not a quiz.");
    // Whole-book questions are labeled with the book's own name.
    expect(discuss).toMatch(/footer>\s*\{\s*isBook \? \(\s*bookName\s*\) : scene \? \(/);
    expect(discuss).toContain("footer.append(document.createTextNode(bookName));");
    expect(discuss).not.toMatch(/Draft content/);
    expect(discuss).not.toMatch(/first draft/i);
    expect(discuss).not.toMatch(/draft-pill/);
    expect(discuss).not.toMatch(/·\s*draft/i);
    expect(discuss).not.toMatch(/Book-level prompt · draft/);
    // The component itself must not mention draft at all (no leftover class or copy).
    expect(discuss.toLowerCase()).not.toContain("draft");
  });

  it("fails if any component would render the word draft to users or assistive tech", () => {
    const files = walk(path.join(root, "src"));
    const hits = files.flatMap((abs) => {
      const rel = path.relative(root, abs);
      return visibleDraftHits(rel, fs.readFileSync(abs, "utf8"));
    });
    expect(hits, JSON.stringify(hits, null, 2)).toEqual([]);
  });

  it("keeps honest commentary labels and does not touch the Go Deeper summary line", () => {
    const glance = fs.readFileSync(path.join(root, "src/components/book/BookGlance.tsx"), "utf8");
    const teaching = fs.readFileSync(path.join(root, "src/components/scene/SceneTeaching.tsx"), "utf8");
    const extras = fs.readFileSync(path.join(root, "src/components/book/OverviewExtras.tsx"), "utf8");
    expect(glance).toContain("Background commentary, not Scripture text.");
    expect(teaching).toContain("Commentary by our team, not Scripture text.");
    // The Go Deeper hint keeps "Tap to open" from the book-level phrasing change (51581c6).
    expect(extras).toContain("<strong>Go Deeper</strong>");
    expect(extras).toContain("Tap to open");
  });
});
