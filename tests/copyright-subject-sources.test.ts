import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CopyrightPage from "@/app/copyright/page";
import fs from "node:fs";

describe("Subject Guide source credits", () => {
  it("Copyright & Terms credits all three Subject Guide sources", () => {
    const html = renderToStaticMarkup(createElement(CopyrightPage));
    expect(html).toContain('data-testid="copyright-subject-sources"');
    expect(html).toContain("OpenBible.info Topical Bible");
    expect(html).toContain("Brady Stephenson");
    expect(html).toContain("BibleData");
    expect(html).toContain("CC BY 4.0");
    expect(html).toContain("filtered and adapted");
    expect(html).toContain("Nave");
    expect(html).toContain("public domain");
    expect(html).toContain("Berean Standard Bible (BSB)");
  });

  it("the topic page footer always credits OpenBible.info, BibleData and Nave", () => {
    const src = fs.readFileSync("src/app/topics/[slug]/page.tsx", "utf8");
    const footer = src.slice(src.indexOf('data-testid="topic-attribution"'));
    expect(footer).not.toContain('topLayer?.kind === "openbible" ?');
    expect(footer).toContain("OpenBible.info Topical Bible");
    expect(footer).toContain("BibleData");
    expect(footer).toContain("Nave");
  });

});
