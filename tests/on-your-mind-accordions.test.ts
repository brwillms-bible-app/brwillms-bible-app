import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";
import { FEELING_STATES } from "@/lib/feelingFinder/states";
import { FEATURED_SUBJECT_CHIPS, FEATURED_SUBJECT_GROUPS } from "@/lib/topics/types";

function render() {
  const data = buildFeelingFinderData();
  return renderToStaticMarkup(
    createElement(FeelingFinder, {
      states: data.states,
      crisisPassages: data.crisisPassages,
      crisisBridge: data.crisisBridge,
    }),
  );
}

const comp = readFileSync("src/components/feelingFinder/FeelingFinder.tsx", "utf8");
const css = readFileSync("src/app/on-your-mind.css", "utf8");

describe("/on-your-mind collapsible mood groups", () => {
  it("renders the three mood groups as collapsed accordion buttons on a fresh visit", () => {
    const html = render();
    for (const tone of ["heavy", "searching", "bright"]) {
      expect(html).toContain('data-testid="ff-acc-toggle-' + tone + '"');
    }
    const toggles = html.match(/class="ff-acc-toggle"[^>]*/g) ?? [];
    expect(toggles).toHaveLength(3);
    for (const t of toggles) expect(t).toContain('aria-expanded="false"');
    expect(html).toContain("When it&#x27;s heavy");
    expect(html).toContain("When you&#x27;re searching or waiting");
    expect(html).toContain("When your heart is glad");
  });

  it("keeps every feeling pill in the page (inside collapsed panels) for first-visit and no-JS readers", () => {
    const html = render();
    for (const s of FEELING_STATES) expect(html).toContain('data-testid="ff-chip-' + s.id + '"');
    const hiddenPanels = html.match(/class="ff-acc-panel" hidden=""/g) ?? [];
    expect(hiddenPanels).toHaveLength(3);
  });

  it("shows a short muted preview on each collapsed group and a chevron", () => {
    const html = render();
    expect((html.match(/class="ff-acc-preview"/g) ?? []).length).toBe(3);
    expect((html.match(/class="ff-acc-chevron"/g) ?? []).length).toBe(3);
    expect(html).toContain("Grieving a loss, Pouring out a lament, Feeling abandoned by God…");
  });

  it("opens the matching mood group when a feeling is picked or typed results match", () => {
    expect(comp).toContain("if (selected) autoOpenTones.add(selected.tone);");
    expect(comp).toContain('response?.kind === "matches"');
    expect(comp).toContain("autoOpenTones.add(m.state.tone);");
  });

  it("styles the accordion cards with clear separation in light and night themes", () => {
    expect(css).toContain(".ff-acc {");
    expect(css).toContain(".ff-acc.is-open .ff-acc-chevron");
    expect(css).toContain('html[data-theme="night"] .ff-acc');
    expect(css).toContain(".ff-acc-panel[hidden] { display: none; }");
  });
});

describe("/on-your-mind featured subject groups", () => {
  it("puts every featured subject chip in exactly one warm, plain-language group", () => {
    expect(FEATURED_SUBJECT_GROUPS.map((g) => g.heading)).toEqual([
      "Faith & God's character",
      "Daily life & relationships",
      "Hard seasons & guidance",
    ]);
    const grouped = FEATURED_SUBJECT_GROUPS.flatMap((g) => g.slugs);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(FEATURED_SUBJECT_CHIPS.map((c) => c.slug).sort());
  });

  it("uses the same accordion pattern for subjects and never brands groups with dataset names", () => {
    expect(comp).toContain("FEATURED_SUBJECT_GROUPS.map");
    expect(comp).toContain('data-testid="ff-subject-chips"');
    for (const chip of FEATURED_SUBJECT_CHIPS) {
      expect(comp).toContain('data-testid={"ff-subject-chip-" + chip.slug}');
    }
    for (const g of FEATURED_SUBJECT_GROUPS) {
      expect(g.heading).not.toMatch(/nave|openbible|bibledata/i);
    }
  });

  it("keeps the one search box above the browse tabs", () => {
    const html = render();
    expect(html.indexOf('data-testid="ff-input"')).toBeLessThan(html.indexOf('data-testid="ff-groups"'));
  });
});
