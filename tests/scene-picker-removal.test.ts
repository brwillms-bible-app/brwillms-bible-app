import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { SceneStatusPills } from "@/components/SceneStatusCard";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

describe("scene picker removed (arrows, dots, counter) from every book and home", () => {
  it("the GenesisCarousel component file is gone and nothing in src uses it", () => {
    expect(fs.existsSync(path.join(root, "src/components/GenesisCarousel.tsx"))).toBe(false);
    for (const file of walk(path.join(root, "src")).filter((f) => /\.(tsx?|css)$/.test(f))) {
      const text = fs.readFileSync(file, "utf8");
      const rel = path.relative(root, file);
      expect(text, rel).not.toContain("GenesisCarousel");
      expect(text, rel).not.toContain("genesis-carousel");
      expect(text, rel).not.toContain("carousel-prev");
      expect(text, rel).not.toContain("carousel-next");
    }
  });

  it("no book page (Genesis or any other book) renders a picker", () => {
    const page = src("src/app/book/[slug]/page.tsx");
    expect(page).not.toMatch(/Carousel/);
    expect(page).not.toContain('aria-roledescription="carousel"');
    // The scene list is still the way in.
    expect(page).toContain("<BookHubClient");
    expect(src("src/components/book/BookHubClient.tsx")).toContain("<SceneGrid");
  });

  it("the home book focus renders no picker, but still has Continue and the scene lists", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).not.toContain("GenesisCarousel");
    expect(focus).not.toContain("book.slides}");
    expect(focus).not.toContain("aria-roledescription");
    expect(focus).toContain("<HomeContinueCard");
    expect(focus).toContain("<ContinueListeningBar");
    const home = src("src/app/page.tsx");
    expect(home).toContain("<SceneStatusCard");
    expect(home).not.toMatch(/GenesisCarousel/);
  });

  it("the dots, counter and live region are gone with it", () => {
    const all = walk(path.join(root, "src"))
      .filter((f) => /\.tsx$/.test(f))
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    expect(all).not.toMatch(/\d+ of \$\{items\.length\}/);
    expect(all).not.toContain("carousel-dot");
    expect(all).not.toContain("carousel-count");
  });
});

describe("the last-read scene is marked in the scene list", () => {
  it("renders a visible, accessible 'Last read' tag", () => {
    const html = renderToStaticMarkup(SceneStatusPills({ done: false, next: false, last: true }) as never);
    expect(html).toContain('data-testid="scene-last-read"');
    expect(html).toContain("Last read");
    // The dot glyph is decorative; the words carry the meaning for screen readers.
    expect(html).toContain('aria-hidden="true"');
  });

  it("renders nothing when the scene is not the last-read one", () => {
    expect(SceneStatusPills({ done: false, next: false, last: false })).toBeNull();
    expect(SceneStatusPills({ done: false, next: false })).toBeNull();
    const withRead = renderToStaticMarkup(SceneStatusPills({ done: true, next: false, last: false }) as never);
    expect(withRead).not.toContain("Last read");
  });

  it("can show beside Read and Next without replacing them", () => {
    const html = renderToStaticMarkup(SceneStatusPills({ done: true, next: false, last: true }) as never);
    expect(html).toContain("Last read");
    expect(html).toContain("scene-read-pill");
  });

  it("the book scene grid and the home scene cards both use the last-read record", () => {
    const grid = src("src/components/book/SceneGrid.tsx");
    const card = src("src/components/SceneStatusCard.tsx");
    const hook = src("src/components/useLastReadScene.ts");
    expect(hook).toContain("readLastScene");
    expect(hook).toContain("LAST_SCENE_EVENT");
    expect(grid).toContain("useLastReadScene");
    expect(grid).toContain("is-last-read");
    expect(grid).toMatch(/last=\{last\}/);
    expect(card).toContain("useLastReadScene");
    expect(card).toContain("is-last-read");
  });

  it("is only decided after the browser has been read, so the server render shows no marker", () => {
    const hook = src("src/components/useLastReadScene.ts");
    expect(hook).toMatch(/useState<[^>]*>\(\{ ready: false, sceneId: null \}\)/);
    expect(src("src/components/book/SceneGrid.tsx")).toContain("lastRead.ready");
  });

  it("is styled in the app palette for light and night, and the Continue bar still works", () => {
    const css = src("src/app/friday-fixes.css");
    expect(css).toContain(".scene-last-pill");
    expect(css).toMatch(/html\[data-theme="night"\] \.scene-last-pill/);
    expect(css).toContain(".hub-card.is-last-read");
    expect(css).toContain(".scene-card.is-last-read");
    const hub = src("src/components/book/BookHubClient.tsx");
    expect(hub).toContain("<ContinueCard");
  });
});
