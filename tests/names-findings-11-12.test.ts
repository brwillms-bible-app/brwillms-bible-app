import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("audit finding 11: one name per place (Books, Timeline, Progress)", () => {
  it("calls the timeline 'Timeline' on every link, back label, heading and page title", () => {
    const timelineLinks = [
      "src/components/HomeQuickLinks.tsx",
      "src/app/quizzes/page.tsx",
      "src/components/book/BookHubClient.tsx",
      "src/components/book/TimelineStrip.tsx",
    ];
    for (const f of timelineLinks) {
      const s = src(f);
      expect(s, f).toMatch(/href="\/timeline"[^>]*>\s*Timeline\s*<\/Link>/);
      expect(s, f).not.toMatch(/Bible timeline\s*<\/Link>/);
    }
    // The hub Timeline group is titled "Timeline"; its one whole-Bible link uses the council's plain label (BT14).
    const landing = src("src/components/book/landing/BookLanding.tsx");
    expect(landing).toContain('<HubBookTimeline slug={book.slug} />');
    expect(src("src/components/book/landing/LandingChecklist.tsx")).toContain('id="timeline" title="Timeline"');
    const hub = src("src/components/book/landing/HubBookTimeline.tsx");
    expect(hub).toContain("href={bookTimelineWholeHref(slug)}");
    expect(hub).toContain("See where this book fits in the whole Bible story");
    expect(hub).not.toMatch(/Bible timeline\s*<\/Link>/);
    const view = src("src/components/timeline/BibleTimelineView.tsx");
    expect(view).toContain('<SectionHeader title="Timeline">');
    expect(view).toMatch(/id="album-timeline-heading">\s*Timeline\s*<\/h2>/);
    expect(view).not.toContain("The whole Bible, in order");
    expect(src("src/app/timeline/page.tsx")).toContain(': "Timeline" };');
    // Legacy timeline origin now goes through legacy(), which keeps the "Timeline" label and carries ?via=.
    expect(src("src/lib/readBack.ts")).toContain('legacy("/timeline", "Timeline", "timeline")');
    expect(src("src/lib/personBack.ts")).toContain('href: "/timeline", label: "Timeline"');
  });

  it("calls the book switcher 'Books' in its heading and aria-labels", () => {
    expect(src("src/components/book/BookSwitcher.tsx")).toMatch(/book-picker-title">\s*Books\s*\n/);
    const lib = src("src/lib/bookSwitcher.ts");
    expect(lib).not.toContain("Choose a book");
  });

  it("calls the progress page 'Progress' in its heading, title, Home cards and dashboard", () => {
    const page = src("src/app/progress/page.tsx");
    expect(page).toContain('title: "Progress"');
    expect(page).toContain('<SectionHeader title="Progress"');
    expect(page).not.toContain("Your reading across the Bible");
    const card = src("src/components/progress/BibleProgressCard.tsx");
    expect(card).toMatch(/bp-card-title">\s*Progress\s*<\/h2>/);
    expect(card).toMatch(/data-testid="bible-progress-link">\s*Progress\s*<\/Link>/);
    // H1: the older second Progress panel is merged into the one card above.
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("<BibleProgressCard");
  });
});

describe("audit finding 12: Settings has a Progress link and a Reset group", () => {
  it("renames the reset heading to 'Reset' and adds a separate 'Progress' link to /progress", () => {
    const menu = src("src/components/SettingsMenu.tsx");
    expect(menu).not.toContain(">Your progress</p>");
    expect(menu).toMatch(/<p className="settings-reset-label">Reset<\/p>[\s\S]*settings-reset-soft[\s\S]*settings-reset-hard/);
    expect(menu).toMatch(
      /<p className="settings-reset-label">Progress<\/p>\s*<Link href="\/progress"[^\n]*data-testid="settings-progress"[^\n]*>\s*Progress\s*<\/Link>/,
    );
    // The Progress link sits in its own group, before the Reset group.
    expect(menu.indexOf('data-testid="settings-progress"')).toBeLessThan(menu.indexOf(">Reset</p>"));
  });
});
