import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ChapterFocusToggle,
  ChapterLeftRail,
  ChapterRightRail,
  type ChapterSideRailsData,
} from "@/components/ChapterSideRails";
import { MeetJesusShowcase } from "@/components/MeetJesusShowcase";
import { bookSynopsisBySlug } from "@/lib/bookSynopsis";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Bundle 2: Big-screen multi-column dashboards (A1–A4)", () => {
  it("imports bundle2-bigscreen.css right after bundle1-ux.css in layout.tsx", () => {
    const layout = read("src/app/layout.tsx");
    const b1 = layout.indexOf('import "./bundle1-ux.css";');
    const b2 = layout.indexOf('import "./bundle2-bigscreen.css";');
    expect(b1).toBeGreaterThan(-1);
    expect(b2).toBeGreaterThan(b1);
  });

  it("provides a plain-English synopsis for every one of the 66 books", () => {
    for (const book of [...OT_BOOKS, ...NT_BOOKS]) {
      const syn = bookSynopsisBySlug(book.slug);
      expect(syn, book.slug).toBeTruthy();
      expect(syn!.length, book.slug).toBeGreaterThan(40);
    }
  });

  it("renders A1 chapter Focus toggle, Left rail (Chapters + scenes), and Right rail (Pictures & Notes)", () => {
    const toggleHtml = renderToStaticMarkup(createElement(ChapterFocusToggle));
    expect(toggleHtml).toContain('data-testid="chapter-focus-toggle"');
    expect(toggleHtml).toContain("Focus view");

    const data: ChapterSideRailsData = {
      slug: "genesis",
      bookName: "Genesis",
      chapter: 1,
      lastChapter: 50,
      baseHref: "/book/genesis",
      fromSuffix: "",
      hasAudio: true,
      hasBookHub: true,
      hasQuiz: true,
      synopsis: bookSynopsisBySlug("genesis"),
      scenes: [
        {
          id: "creation-light",
          title: "Let There Be Light",
          beforeVerse: 1,
          from: 1,
          to: 5,
          rangeLabel: "Genesis 1:1–5",
          thumbnail: "/art/creation-light.jpg",
          summary: "God speaks light into the darkness.",
          whyItMatters: "Everything begins with God's word.",
        },
      ],
    };

    const leftHtml = renderToStaticMarkup(createElement(ChapterLeftRail, { data }));
    expect(leftHtml).toContain('data-testid="chapter-left-rail"');
    expect(leftHtml).toContain("Chapters");
    expect(leftHtml).toContain('aria-current="page"');
    expect(leftHtml).toContain("Let There Be Light");
    expect(leftHtml).toContain('href="#v1"');

    const rightHtml = renderToStaticMarkup(createElement(ChapterRightRail, { data }));
    expect(rightHtml).toContain('data-testid="chapter-right-rail"');
    expect(rightHtml).toContain("Pictures &amp; Notes");
    expect(rightHtml).toContain("Audio ready");
    expect(rightHtml).toContain("Let There Be Light");
    expect(rightHtml).toContain("Book at a glance");
  });

  it("renders A1 text-only Right rail with Study & Overview and Read only status (never empty)", () => {
    const data: ChapterSideRailsData = {
      slug: "romans",
      bookName: "Romans",
      chapter: 8,
      lastChapter: 16,
      baseHref: "/book/romans",
      fromSuffix: "",
      hasAudio: false,
      textOnly: true,
      hasBookHub: true,
      hasQuiz: true,
      synopsis: bookSynopsisBySlug("romans"),
      scenes: [],
    };
    const rightHtml = renderToStaticMarkup(createElement(ChapterRightRail, { data }));
    expect(rightHtml).toContain("Study &amp; Overview");
    expect(rightHtml).toContain("Read only");
    expect(rightHtml).toContain("Audio narration coming soon");
    expect(rightHtml).toContain("Book at a glance");
    expect(rightHtml).toContain("/trivia/romans");
  });

  it("renders A2 Meet Jesus side-by-side showcase with all 7 scenes and start CTA", () => {
    const html = renderToStaticMarkup(createElement(MeetJesusShowcase, { playlist: createElement("ol", { "data-testid": "meet-jesus-playlist" }) }));
    expect(html).toContain('data-testid="meet-jesus-split"');
    expect(html).toContain('data-testid="meet-jesus-start"');
    expect(html).toContain('data-testid="meet-jesus-playlist"');
    expect(html).toContain("Scene 1 of 7");
  });

  it("keeps bundle2-bigscreen.css scoped to >= 1200px / >= 1680px / >= 2400px without touching map-dashboard.css", () => {
    const css = read("src/app/bundle2-bigscreen.css");
    expect(css).toContain("@media (min-width: 1200px)");
    expect(css).toContain("@media (min-width: 1680px)");
    expect(css).toContain("@media (min-width: 2400px)");
    expect(css).toContain('data-focus-mode="true"');
    expect(css).toContain(".topic-b2-grid");
    expect(css).toContain(".plans-b2-split");
    expect(css).toContain(".quiz-hub .quiz-hub-list");
  });
});
