import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TopicPage from "@/app/topics/[slug]/page";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";

const root = path.resolve(__dirname, "..");

describe("Topical UI branding: datasets credited only in the attribution footer", () => {
  it("topic pages show dataset names only in the footer", async () => {
    for (const slug of ["grief", "prayer", "loneliness", "anxiety", "suicide"]) {
      const el = await TopicPage({ params: Promise.resolve({ slug }) });
      const html = renderToStaticMarkup(el as React.ReactElement);
      const footerStart = html.indexOf('data-testid="topic-attribution"');
      expect(footerStart).toBeGreaterThan(0);
      const before = html.slice(0, footerStart);
      const footer = html.slice(footerStart);
      expect(before).not.toMatch(/Nave/);
      expect(before).not.toMatch(/OpenBible/);
      expect(before).not.toMatch(/BibleData/);
      expect(footer).toContain("OpenBible.info Topical Bible");
      expect(footer).toContain("Brady Stephenson");
      expect(footer).toContain("CC BY 4.0");
      expect(footer).toContain("Nave");
      expect(html).toContain("Subject Guide");
    }
    const grief = renderToStaticMarkup((await TopicPage({ params: Promise.resolve({ slug: "grief" }) })) as React.ReactElement);
    expect(grief).toContain("Deep study");
    expect(grief).toContain("Study notes");
  });

  it("metadata description does not name the dataset", () => {
    const src = fs.readFileSync(path.join(root, "src/app/topics/[slug]/page.tsx"), "utf8");
    expect(src).toContain('description: "Scripture verses on " + topic.title + ", linked into Emmaus."');
  });

  it("What's on your mind subject copy does not name the dataset", () => {
    const data = buildFeelingFinderData();
    const html = renderToStaticMarkup(
      createElement(FeelingFinder, { states: data.states, crisisPassages: data.crisisPassages, crisisBridge: data.crisisBridge }),
    );
    const src = fs.readFileSync(path.join(root, "src/components/feelingFinder/FeelingFinder.tsx"), "utf8");
    expect(src).toContain("Type any of 5,000+ Bible subjects");
    expect(src).not.toMatch(/Nave/);
    expect(src).not.toMatch(/OpenBible/);
    expect(html).not.toMatch(/Nave/);
    expect(html).not.toMatch(/OpenBible/);
  });
});
