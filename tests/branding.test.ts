import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const srcText = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const OLD_NAME = /Picture Bible Adventures|In the Beginning Picture Bible Adventures|Bereshit/i;

describe("Emmaus branding", () => {
  it("sets root metadata to Emmaus with the journey tagline", () => {
    const layout = srcText("src/app/layout.tsx");
    expect(layout).toContain('applicationName: "Emmaus"');
    expect(layout).toContain('default: "Emmaus"');
    expect(layout).toContain('template: "%s · Emmaus"');
    expect(layout).toContain('description: "A Journey with God"');
    expect(layout).not.toContain("A Walk with God");
    expect(layout).toContain('siteName: "Emmaus"');
    expect(layout).toMatch(/openGraph:[\s\S]*title: "Emmaus"/);
    expect(layout).toMatch(/twitter:[\s\S]*title: "Emmaus"/);
    expect(layout).toContain('className="logo-name">Emmaus<');
    expect(layout).toContain('className="logo-tagline">A Journey with God<');
    expect(layout).toContain('aria-label="Emmaus, A Journey with God"');
    expect(layout).not.toMatch(OLD_NAME);
  });

  it("shows the tagline in the slim top bar, with no second Emmaus hero on Home, and Emmaus on the collection kicker", () => {
    const home = srcText("src/app/page.tsx");
    const collection = srcText("src/app/collection/page.tsx");
    const collectionHero = srcText("src/components/collection/CollectionHero.tsx");
    // The top bar carries Emmaus and the tagline; Home no longer repeats them in a hero block.
    expect(home).not.toContain("<SectionHeader");
    expect(home).not.toContain('variant="brand"');
    expect(home).not.toContain("Explore the Bible, one picture at a time");
    expect(home).toContain('<h1 className="sr-only">Emmaus, A Journey with God</h1>');
    expect(home).not.toMatch(/<h1>\s*Explore the Bible/);
    expect(home).not.toMatch(/<h1[^>]*>Explore/);
    expect(home).not.toMatch(OLD_NAME);
    expect(collection).toContain('title: "My Album"');
    expect(collection).toContain('description: "An album of the story that fills as you read."');
    expect(collectionHero).toContain('className="hub-kicker">Emmaus<');
    expect(collection).not.toMatch(OLD_NAME);
    expect(collectionHero).not.toMatch(OLD_NAME);
  });

  it("does not leave the old product name in src UI or metadata files", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(rel);
        else if (/\.(tsx|ts|jsx|js|css|md|json)$/.test(entry.name)) files.push(rel);
      }
    };
    walk(path.join(root, "src"));
    const hits: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      if (OLD_NAME.test(text)) hits.push(path.relative(root, file));
    }
    expect(hits).toEqual([]);
  });

  it("uses the header menu Continue, Home, My Album", () => {
    const layout = srcText("src/app/layout.tsx");
    const nav = srcText("src/components/MainNav.tsx") + srcText("src/lib/navSections.ts");
    expect(layout).toContain("<MainNav");
    expect(nav).toContain('href: "/"');
    expect(nav).toContain('label: "Home"');
    expect(nav).toContain('href: "/book/genesis"');
    expect(nav).toContain('label: "Continue"');
    expect(nav).toContain('href: "/collection"');
    expect(nav).toContain('label: "My Album"');
    expect(nav).not.toContain('href: "/quizzes"');
    expect(nav).not.toContain('label: "Quizzes"');
    const navOrder = srcText("src/lib/navSections.ts");
    const journeyAt = navOrder.indexOf('label: "Continue"');
    const scenesAt = navOrder.indexOf('label: "Home"');
    const collectionAt = navOrder.indexOf('label: "My Album"');
    expect(journeyAt).toBeGreaterThan(-1);
    expect(journeyAt).toBeLessThan(scenesAt);
    expect(scenesAt).toBeLessThan(collectionAt);
    expect(nav).toContain('aria-current={isActive ? "page" : undefined}');
    expect(nav).toContain("usePathname");
    expect(nav).not.toMatch(/Copyright/);
    expect(nav).not.toMatch(/>Emmaus</);
    expect(nav).not.toMatch(/>Collection</);
    // Logo stays Emmaus; Genesis is not a header brand label.
    const header = layout.slice(layout.indexOf("<header"), layout.indexOf("</header>"));
    expect(header).toContain('className="logo-name">Emmaus<');
    expect(header).toContain('className="logo-tagline">A Journey with God<');
    expect(header).not.toMatch(/>\s*Genesis\s*</);
  });

  it("keeps a visible footer Copyright & Terms link and does not clip the header", () => {
    const layout = srcText("src/app/layout.tsx");
    const css = srcText("src/app/globals.css");
    expect(layout).toContain("Scripture source: {provider.name}. {provider.attribution}");
    expect(layout).toContain("Free forever: no ads, no subscriptions, no paywalls, no donation requests.");
    expect(layout).toContain("© Emmaus · ");
    expect(layout).toMatch(/<Link href="\/copyright">Copyright &amp; Terms<\/Link>/);
    expect(layout).not.toMatch(/provider\.attribution\.(slice|substring|substr)\(/);
    expect(css).toMatch(/\.topbar\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.topbar nav\s*\{[^}]*flex-wrap:\s*wrap/s);
    expect(css).toMatch(/@media \(max-width: 700px\)\s*\{[\s\S]*?\.topbar nav/);
    expect(css).toMatch(/\.topbar nav a\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.topbar nav a\s*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.footer-copyright a\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.footer \.fineprint, \.footer \.provider-badge \{[^}]*white-space:\s*normal/);
    expect(css).toMatch(/\.footer \.fineprint, \.footer \.provider-badge \{[^}]*overflow:\s*visible/);
    expect(css).not.toMatch(/\.footer[^{]*\{[^}]*(text-overflow:\s*ellipsis|-webkit-line-clamp|white-space:\s*nowrap)/);
    // The copyright page itself is still present.
    expect(srcText("src/app/copyright/page.tsx")).toContain("Copyright");
  });

  it("adds a coming-soon /quizzes page titled Quizzes · Emmaus", () => {
    const pagePath = path.join(root, "src/app/quizzes/page.tsx");
    expect(fs.existsSync(pagePath)).toBe(true);
    const page = srcText("src/app/quizzes/page.tsx");
    expect(page).toContain('title: "Quizzes"');
    expect(page).toContain('title="Quizzes"');
    expect(page).toContain("Quizzes for each {SCOPE_LABEL} scene are coming soon.");
    expect(page).toContain('href="/book/genesis"');
  });


  it("publishes an Emmaus web manifest that launches at the home page", () => {
    const manifest = srcText("src/app/manifest.ts");
    expect(manifest).toContain('name: "Emmaus"');
    expect(manifest).toContain('short_name: "Emmaus"');
    expect(manifest).toContain('description: "A Journey with God"');
    expect(manifest).toContain('start_url: "/"');
    expect(manifest).toContain('display: "standalone"');
    expect(manifest).not.toMatch(OLD_NAME);
    expect(srcText("src/app/layout.tsx")).toContain("appleWebApp");
    expect(srcText("src/app/layout.tsx")).toContain('title: "Emmaus"');
  });

  it("gives Emmaus typographic lead over the tagline in the top bar", () => {
    const css = srcText("src/app/globals.css");
    const home = srcText("src/app/page.tsx");
    // Home has no brand hero any more; the SectionHeader brand variant stays available but unused there.
    expect(home).not.toContain("variant=\"brand\"");
    expect(srcText("src/components/SectionHeader.tsx")).toContain('variant === "brand" ? "hero-brand"');
    expect(css).toMatch(/\.hero-brand \{[\s\S]*?font-size: clamp\(52px, 14vw, 96px\)/);
    expect(css).toMatch(/\.hero-tagline \{[\s\S]*?font-size: clamp\(15\.6px, 4\.2vw, 28\.8px\)/);
    expect(css).toMatch(/\.hero-tagline \{[\s\S]*?font-style: italic/);
    expect(css).toMatch(/\.hero-explore \{[\s\S]*?font-size: clamp\(1rem, 1\.8vw \+ 0\.6rem, 1\.4rem\)/);
    expect(css).toMatch(/\.topbar \.logo-name \{[\s\S]*?font-size: clamp\(1\.35rem, 0\.8vw \+ 1\.2rem, 1\.75rem\)/);
    expect(css).toMatch(/\.topbar \.logo-tagline \{[\s\S]*?font-size: clamp\(0\.68rem, 0\.35vw \+ 0\.62rem, 0\.85rem\)/);
    expect(css).toMatch(/\.hero-brand \{[^}]*text-transform:\s*uppercase/);
    expect(css).not.toMatch(/\.hero h1 \{ font-size: 2\.3rem/);
  });
});
