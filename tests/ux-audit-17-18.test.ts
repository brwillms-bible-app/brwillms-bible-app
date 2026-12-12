import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("UX audit finding 17: scene bottom bar must not cover the footer on phones", () => {
  const css = src("src/app/friday-fixes.css");

  it("pads the site footer by the bar height plus the safe area where the bar is fixed", () => {
    expect(css).toMatch(/--scene-bottom-bar-height:\s*\d+px/);
    const block = css.match(
      /@media \(max-width: 860px\) \{\s*body:has\(\.scene-page \.story-step-nav\) > \.footer \{[^}]*\}/,
    );
    expect(block).not.toBeNull();
    expect(block![0]).toContain("var(--scene-bottom-bar-height)");
    expect(block![0]).toContain("env(safe-area-inset-bottom");
  });

  it("keeps the scene bar fixed only at 860px and below, so wide screens get no extra gap", () => {
    const globals = src("src/app/globals.css");
    const fixed = globals.indexOf(".scene-page .story-step-nav {\n    position: fixed");
    expect(fixed).toBeGreaterThan(-1);
    const media = globals.lastIndexOf("@media (max-width: 860px)", fixed);
    expect(media).toBeGreaterThan(-1);
    // The footer clearance is declared only inside the same phone breakpoint.
    const rule = css.indexOf("body:has(.scene-page .story-step-nav) > .footer");
    expect(rule).toBeGreaterThan(-1);
    const ruleMedia = css.lastIndexOf("@media", rule);
    expect(css.slice(ruleMedia, ruleMedia + 30)).toContain("max-width: 860px");
    expect(css).not.toMatch(/\n\s*\.footer \{[^}]*--scene-bottom-bar-height/);
  });

  it("still renders the footer with the Copyright & Terms link after main", () => {
    const layout = src("src/app/layout.tsx");
    expect(layout.indexOf("<footer className=\"footer\">")).toBeGreaterThan(layout.indexOf("<main"));
    expect(layout).toContain("Copyright &amp; Terms");
  });
});

describe("UX audit finding 18: Close at the top of the Settings sheet", () => {
  const menu = src("src/components/SettingsMenu.tsx");
  const css = src("src/app/friday-fixes.css");

  it("adds a labelled Close button in the sheet header, before the settings", () => {
    const head = menu.indexOf('className="settings-panel-head"');
    const top = menu.indexOf('data-testid="settings-close-top"');
    const fieldset = menu.indexOf('className="settings-fieldset"');
    expect(head).toBeGreaterThan(-1);
    expect(top).toBeGreaterThan(head);
    expect(top).toBeLessThan(fieldset);
    expect(menu).toContain('aria-label="Close settings"');
    expect(menu).toContain('id={`${titleId}-title`} className="settings-panel-title"');
  });

  it("closes the sheet and returns focus to the gear", () => {
    const top = menu.indexOf('data-testid="settings-close-top"');
    const handler = menu.slice(top, top + 300);
    expect(handler).toContain("setOpen(false)");
    expect(handler).toContain("buttonRef.current?.focus()");
  });

  it("keeps the bottom Close button", () => {
    const closes = menu.match(/\n\s*Close\n\s*<\/button>/g) ?? [];
    expect(closes.length).toBe(2);
    expect(menu.indexOf('className="hub-btn secondary"\n            onClick')).toBeGreaterThan(
      menu.indexOf('data-testid="settings-close-top"'),
    );
  });

  it("keeps the header in view while the sheet scrolls, with a 44px tap target", () => {
    expect(css).toMatch(/\.settings-panel-head \{[^}]*position:\s*sticky/);
    expect(css).toMatch(/\.settings-panel \.settings-close-top \{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.settings-panel \.settings-close-top \{[^}]*min-width:\s*44px/);
  });
});
