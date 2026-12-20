import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";
import { detectCrisis } from "@/lib/feelingFinder/crisis";
import { respondToFeelingInput } from "@/lib/feelingFinder/match";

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
const src = readFileSync("src/components/feelingFinder/FeelingFinder.tsx", "utf8");

describe("Condensed /on-your-mind layout", () => {
  it("(a) has exactly one search input and no separate subject search box", () => {
    const html = render();
    const inputs = html.match(/<input\b/g) ?? [];
    expect(inputs).toHaveLength(1);
    expect(html).toContain('data-testid="ff-input"');
    expect(html).not.toContain("ff-subject-input");
    expect(html).toContain("search any Bible subject");
  });

  it("(b) renders the Feelings | Subjects toggle with Feelings selected by default and only one pill wall", () => {
    const html = render();
    expect(html).toContain('role="tablist"');
    expect(html).toMatch(/data-testid="ff-tab-feelings"[^>]*|aria-selected="true"[^>]*data-testid="ff-tab-feelings"/);
    const feelingsTab = html.slice(html.indexOf('id="ff-tab-feelings"'), html.indexOf('id="ff-tab-subjects"'));
    expect(feelingsTab).toContain('aria-selected="true"');
    const subjectsTab = html.slice(html.indexOf('id="ff-tab-subjects"'));
    expect(subjectsTab.slice(0, 300)).toContain('aria-selected="false"');
    expect(html).toContain('data-testid="ff-groups"');
    expect(html).toContain('data-testid="ff-chip-');
    expect(html).not.toContain('data-testid="ff-subject-chips"');
    expect(src).toContain('onClick={() => setTab("subjects")}');
    expect(src).toContain('onClick={() => setTab("feelings")}');
    expect(src).toContain('tab === "feelings" ? (');
  });

  it("(c) tapping a feeling chip or a subject pill clears the typed query and stale hits", () => {
    const helper = src.slice(src.indexOf("const clearTypedSearch ="), src.indexOf("const chooseFeeling"));
    for (const call of ['setText("")', "setSubjectHits([])", "setSubjectSearching(false)"]) expect(helper).toContain(call);
    const feeling = src.slice(src.indexOf("const chooseFeeling ="), src.indexOf("const chooseSubject ="));
    expect(feeling).toContain("clearTypedSearch();");
    const subject = src.slice(src.indexOf("const chooseSubject ="), src.indexOf("const showTypedResults"));
    expect(subject).toContain("clearTypedSearch();");
    expect(src).toContain("onClick={() => chooseFeeling(s.id)}");
    expect(src).toContain("onClick={() => chooseSubject(chip.slug)}");
  });

  it("shows the selected feeling card or topic panel right below the search bar, above the toggle", () => {
    const results = src.indexOf('className="ff-results"');
    const card = src.indexOf("<StateCard state={selected}");
    const panel = src.indexOf('data-testid="ff-subjects"');
    const tabs = src.indexOf('role="tablist"');
    expect(results).toBeLessThan(card);
    expect(card).toBeLessThan(tabs);
    expect(panel).toBeLessThan(tabs);
  });

  it("(d) crisis phrases trigger the 988/911 path first, live, and hide the browse tabs", () => {
    for (const phrase of ["I want to kill myself", "thinking about suicide", "I want to end my life"]) {
      expect(detectCrisis(phrase).crisis).toBe(true);
      expect(respondToFeelingInput(phrase).kind).toBe("crisis");
    }
    expect(src).toContain("const crisis = useMemo(() => detectCrisis(text).crisis, [text]);");
    expect(src).toContain("{showCrisis ? <CrisisNote");
    expect(src).toContain("{!showCrisis ? (\n        <div className=\"ff-browse\"");
    const crisisIdx = src.indexOf("{showCrisis ? <CrisisNote");
    expect(crisisIdx).toBeLessThan(src.indexOf('data-testid="ff-combined-results"'));
  });
});
