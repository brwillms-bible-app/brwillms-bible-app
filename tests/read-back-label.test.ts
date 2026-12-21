import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BackButton } from "@/components/BackButton";
import {
  carryReadFrom,
  planFromValue,
  readBackTarget,
  readFromInSearch,
  readFromSuffix,
  withReadFrom,
} from "@/lib/readBack";
import { hasBookPage } from "@/lib/plainReading";
import { hasBundledChapterPage } from "@/lib/readingPlans/href";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const psalm = { slug: "psalm", name: "Psalm" };

function markup(from: string | string[] | undefined, book = psalm) {
  const back = readBackTarget(from, book);
  return renderToStaticMarkup(createElement(BackButton, { href: back.href, label: back.label }));
}

describe("/read back label follows where the reader came from", () => {
  it("reading plan: from=plan:<id> shows the plan name and goes to /plans/<id>", () => {
    expect(readBackTarget("plan:psalms-of-comfort", psalm)).toEqual({
      href: "/plans/psalms-of-comfort",
      label: "Psalms of comfort",
      origin: "plan",
    });
    expect(readBackTarget(planFromValue("bible-in-a-year"), psalm)).toMatchObject({
      href: "/plans/bible-in-a-year",
      label: "Bible in a Year",
    });
    const html = markup("plan:psalms-of-comfort");
    expect(html).toContain('href="/plans/psalms-of-comfort"');
    expect(html).toContain("Psalms of comfort");
    expect(html).toContain('aria-label="Back to Psalms of comfort"');
  });

  it("album: from=album shows My Album and goes to /collection", () => {
    expect(readBackTarget("album", psalm)).toEqual({ href: "/collection", label: "My Album", origin: "album" });
    expect(markup("album")).toContain('href="/collection"');
    expect(markup("album")).toContain("My Album");
  });

  it("home: from=home shows Home and goes to /", () => {
    expect(readBackTarget("home", psalm)).toEqual({ href: "/", label: "Home", origin: "home" });
    expect(markup("home")).toContain("Home");
  });

  it("timeline: from=timeline shows Timeline and goes to /timeline", () => {
    expect(readBackTarget("timeline", psalm)).toEqual({
      href: "/timeline",
      label: "Timeline",
      origin: "timeline",
    });
    expect(markup("timeline")).toContain('href="/timeline"');
  });

  it("default: no origin (direct link, reload, Continue) shows the book and goes to /book/<slug>", () => {
    expect(readBackTarget(undefined, psalm)).toEqual({ href: "/book/psalm", label: "Psalms", origin: "book" });
    expect(readBackTarget(undefined, { slug: "matthew", name: "Matthew" })).toEqual({
      href: "/book/matthew",
      label: "Matthew",
      origin: "book",
    });
    const html = markup(undefined);
    expect(html).toContain('href="/book/psalm"');
    expect(html).not.toContain("Reading plans");
  });

  it("unknown origins and unknown plans fall back to the book", () => {
    for (const bad of ["", "plan:no-such-plan", "plan:", "collection", "HOME", "javascript:alert(1)"]) {
      expect(readBackTarget(bad, psalm).origin).toBe("book");
    }
    expect(readBackTarget(["home", "album"], psalm).origin).toBe("home");
  });

  it("the /read page uses the ?from= back target and no longer hard-codes Reading plans", () => {
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    expect(read).toContain("searchParams");
    expect(read).toContain("readBackTarget(from, book, hasBookPage(book.slug), via)");
    expect(read).toContain("<BackButton href={back.href} label={back.label} />");
    expect(read).not.toContain('label="Reading plans"');
  });

  it("the /book/<slug>/<chapter> reader takes the same ?from= back label, defaulting to the book page", () => {
    const book = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(book).toContain("searchParams");
    expect(book).toContain("readBackTarget(from, { slug: book.slug, name: book.name }, true, query?.via)");
    expect(book).toContain("<BackButton href={back.href} label={back.label} />");
    expect(book).toContain("`${hub}/${prev}` + fromSuffix");
    expect(book).toContain("`${hub}/${next}` + fromSuffix");
    expect(readBackTarget(undefined, { slug: "genesis", name: "Genesis" })).toEqual({ href: "/book/genesis", label: "Genesis", origin: "book" });
    expect(readBackTarget("plan:psalms-of-comfort", { slug: "genesis", name: "Genesis" }).href).toBe("/plans/psalms-of-comfort");
  });

  it("a slug with no book page defaults to Home, never to a /book/<slug> that 404s", () => {
    expect(readBackTarget(undefined, { slug: "matthew", name: "Matthew" }, false)).toEqual({ href: "/", label: "Home", origin: "book" });
    expect(readBackTarget("bad", psalm, false).href).toBe("/");
    expect(readBackTarget("album", psalm, false).href).toBe("/collection");
    expect(hasBookPage("matthew")).toBe(true);
    // Romans is live with its own book page since the 66-book release.
    expect(hasBookPage("romans")).toBe(true);
    expect(hasBookPage("psalm")).toBe(false);
    expect(hasBookPage("genesis")).toBe(true);
    expect(hasBookPage("luke")).toBe(true);
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("hasBookPage(book.slug)");
  });

  it("one chapter reader: /read redirects books with book data to /book, keeping ?from=", () => {
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    expect(read).toContain("hasBundledChapterPage(book.name, n)");
    expect(read).toContain("redirect(`/book/${book.slug}/${n}` + readFromSuffix(from))");
    expect(hasBundledChapterPage("Genesis", 2)).toBe(true);
    for (const name of ["Ruth", "Luke", "John", "Joshua", "Exodus"]) expect(hasBundledChapterPage(name, 1)).toBe(true);
    // Romans, Hebrews, and Revelation have bundled chapter pages since the 66-book release.
    for (const name of ["Romans", "Hebrews", "Revelation"]) expect(hasBundledChapterPage(name, 1)).toBe(true);
    // Books without scenes keep the same shell, with progress tracking, and no scene or panel areas.
    expect(read).toContain("<RecordChapterFinished");
    expect(read).toContain("<EndOfBookCard");
    expect(read).toContain("<PlanReadingEnd");
  });
});

describe("?from= on links that open /read", () => {
  it("adds from only to /read links and keeps hashes", () => {
    expect(withReadFrom("/read/psalm/23", "plan:psalms-of-comfort")).toBe("/read/psalm/23?from=plan%3Apsalms-of-comfort");
    expect(withReadFrom("/read/matthew/1#v3", "home")).toBe("/read/matthew/1?from=home#v3");
    // /book chapters are the same reader as /read, so they carry the origin too (hub and scenes do not).
    expect(withReadFrom("/book/john/3", "home")).toBe("/book/john/3?from=home");
    expect(withReadFrom("/book/john/2#v13", "home")).toBe("/book/john/2?from=home#v13");
    expect(withReadFrom("/book/john", "home")).toBe("/book/john");
    expect(withReadFrom("/scene/creation-light", "home")).toBe("/scene/creation-light");
    expect(withReadFrom("/plans", "home")).toBe("/plans");
  });

  it("Previous/Next and plan keep-reading carry the current origin", () => {
    expect(readFromInSearch("?from=plan%3Apsalms-of-comfort")).toBe("plan:psalms-of-comfort");
    expect(carryReadFrom("/read/psalm/24", "?from=plan%3Apsalms-of-comfort")).toBe(
      "/read/psalm/24?from=plan%3Apsalms-of-comfort",
    );
    expect(carryReadFrom("/read/psalm/24", "")).toBe("/read/psalm/24");
    expect(carryReadFrom("/read/psalm/24", null)).toBe("/read/psalm/24");
    expect(carryReadFrom("/book/john/4", "?from=home")).toBe("/book/john/4?from=home");
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    expect(read).toContain("`/read/${book.slug}/${prev}` + readFromSuffix(from)");
    expect(read).toContain("`/read/${book.slug}/${next}` + readFromSuffix(from)");
    expect(readFromSuffix("plan:psalms-of-comfort")).toBe("?from=plan%3Apsalms-of-comfort");
    expect(readFromSuffix("home")).toBe("?from=home");
    expect(readFromSuffix(undefined)).toBe("");
    expect(readFromSuffix("plan:no-such-plan")).toBe("");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("carry(nextHref)");
  });

  it("plan pages mark their /read links with from=plan:<id>", () => {
    const detail = src("src/components/plans/PlanDetail.tsx");
    expect(detail).toContain("withReadFrom(resolveDayHref(day.passages).href, fromPlan)");
    expect(detail).toContain("withReadFrom(resolveDayHref(plan.days[0]?.passages ?? []).href, fromPlan)");
    expect(src("src/components/plans/PlanList.tsx")).toContain("planFromValue(plan.id)");
  });

  it("Home links mark their /read links with from=home", () => {
    const today = src("src/components/plans/TodayReadingCard.tsx");
    expect(today).toContain('}), "home")');
    expect(today).toContain('withReadFrom(side.href, "home")');
    expect(src("src/components/HomeStoryFocus.tsx")).toContain('withReadFrom(readHrefRaw, "home")');
  });
});
