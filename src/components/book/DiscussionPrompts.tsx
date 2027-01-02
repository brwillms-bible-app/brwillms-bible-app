"use client";

import { ExpandMark } from "@/components/ExpandMark";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { BookSceneEntry, DiscussionPrompt } from "@/lib/books";

/** Empty-state copy is pending Barry's approval. Swap only this helper. */
export function discussionPromptsEmptyMessage(bookName: string): string {
  return `Discussion prompts for ${bookName} are coming soon.`;
}

function DiscussionPromptsEmpty({
  objectives = [],
  bookName,
  embedded = false,
}: {
  objectives: string[];
  bookName: string;
  embedded?: boolean;
}) {
  const hasObjectives = objectives.length > 0;
  return (
    <section
      id={embedded ? undefined : "hub-discuss"}
      className="hub-section hub-discuss discuss-empty"
      aria-labelledby={hasObjectives ? "hub-discuss-heading" : undefined}
      aria-label={hasObjectives ? undefined : `Go Deeper for ${bookName}`}
      data-testid="discuss-empty"
    >
      {hasObjectives ? (
        <div className="discuss-objectives">
          <h3 id="hub-discuss-heading">What we learn in {bookName}</h3>
          <ul>
            {objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="muted">{discussionPromptsEmptyMessage(bookName)}</p>
    </section>
  );
}

export function DiscussionPrompts({
  prompts = [],
  scenes = [],
  objectives = [],
  bookName = "Genesis",
  embedded = false,
  collapseAbove,
}: {
  prompts: DiscussionPrompt[];
  scenes: BookSceneEntry[];
  objectives: string[];
  bookName?: string;
  embedded?: boolean;
  /** On wide screens the list opens by default; with more prompts than this it starts closed (book landing pages). */
  collapseAbove?: number;
}) {
  if (prompts.length === 0) {
    return <DiscussionPromptsEmpty objectives={objectives} bookName={bookName} embedded={embedded} />;
  }

  return (
    <DiscussionPromptsList
      prompts={prompts}
      scenes={scenes}
      objectives={objectives}
      bookName={bookName}
      embedded={embedded}
      startClosed={collapseAbove !== undefined && prompts.length > collapseAbove}
    />
  );
}

type SectionId = "learn" | "book" | "scenes";

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function DiscussionPromptsList({
  prompts = [],
  scenes = [],
  objectives = [],
  bookName,
  embedded,
  startClosed,
}: {
  prompts: DiscussionPrompt[];
  scenes: BookSceneEntry[];
  objectives: string[];
  bookName: string;
  embedded: boolean;
  startClosed: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  // Phone and tablet start closed; wide shows the Go Deeper view open in its canvas.
  const [open, setOpen] = useState(embedded);
  const [active, setActive] = useState<SectionId | "none" | "auto">("auto");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(3);
  const [wide, setWide] = useState(false);
  const revealOnOpen = useRef(false);

  // When the reader opens Go Deeper, bring the prompts into view if they opened below the fold.
  // On ultra-wide (3440x1440) the Go Deeper row sits at the very bottom of the first screen, so the
  // opened prompts used to appear entirely below the viewport and the tap looked like it did nothing.
  useEffect(() => {
    if (!open || !revealOnOpen.current) return;
    revealOnOpen.current = false;
    const body = document.getElementById("hub-discuss-body");
    if (!body) return;
    const rect = body.getBoundingClientRect();
    const viewportBottom = window.innerHeight - 24;
    if (rect.top > viewportBottom - 80 || rect.bottom < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      (body.closest(".hub-discuss") ?? body).scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }, [open]);
  const toggleOpen = () => {
    setOpen((v) => {
      if (!v) revealOnOpen.current = true;
      return !v;
    });
  };
  useEffect(() => {
    if (embedded) {
      setOpen(true);
      return;
    }
    const stacked = window.matchMedia("(max-width: 1199px)");
    const sync = () => setOpen(!stacked.matches);
    sync();
    stacked.addEventListener("change", sync);
    return () => stacked.removeEventListener("change", sync);
  }, [embedded, startClosed]);

  // Prompts per page: 3 on phones, 4 on tablets, and on wide as many as fit the canvas height.
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setWide(w >= 1200);
      if (w < 768) return setPerPage(3);
      if (w < 1200) return setPerPage(4);
      const cols = w >= 2200 ? 3 : w >= 1600 ? 2 : 1;
      const rows = h >= 1300 ? 4 : h >= 860 ? 3 : 2;
      setPerPage(cols * rows);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  const sceneById = new Map(scenes.map((s) => [s.id, s]));
  const sceneOrder = new Map(scenes.map((s, i) => [s.id, s.order ?? i]));
  const bookLevel = prompts.filter((p) => p.scope === "book" || !p.sceneId);
  const perScene = prompts
    .filter((p) => p.sceneId && p.scope !== "book")
    .slice()
    .sort((a, b) => (sceneOrder.get(a.sceneId ?? "") ?? 999) - (sceneOrder.get(b.sceneId ?? "") ?? 999));

  const sections: { id: SectionId; title: string; meta: string }[] = [];
  if (objectives.length > 0) sections.push({ id: "learn", title: `What we learn in ${bookName}`, meta: plural(objectives.length, "point", "points") });
  if (bookLevel.length > 0)
    sections.push({ id: "book", title: "Questions about the whole book", meta: plural(bookLevel.length, "question", "questions") });
  if (perScene.length > 0)
    sections.push({ id: "scenes", title: "Questions for each scene", meta: `${plural(perScene.length, "question", "questions")}, in story order` });
  const first = sections[0]?.id ?? null;
  const chosen: SectionId | null =
    active === "auto" ? first : active === "none" ? null : sections.some((s) => s.id === active) ? active : first;
  const wideCurrent: SectionId | null = chosen ?? first;

  const list = wideCurrent === "scenes" ? perScene : wideCurrent === "book" ? bookLevel : [];
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const safePage = Math.min(page, pages - 1);
  const start = safePage * perPage;
  const shown = list.slice(start, start + perPage);

  const pick = (id: SectionId, wideView: boolean) => {
    // Wide always shows one group in the right pane, so a tap there only switches groups.
    setActive(!wideView && chosen === id ? "none" : id);
    setPage(0);
  };

  const total = prompts.length + objectives.length;

  const renderPrompt = (p: DiscussionPrompt) => {
    const scene = p.sceneId ? sceneById.get(p.sceneId) : undefined;
    const isBook = p.scope === "book" || !p.sceneId;
    return (
      <blockquote key={p.id} className="discuss-prompt">
        <p>{p.prompt}</p>
        <footer>
          {isBook ? (
            "Book-level prompt"
          ) : scene ? (
            scene.status === "built" ? (
              <>
                <Link href={`/scene/${scene.id}`}>{scene.title}</Link>
                {" · "}
                {scene.reference}
              </>
            ) : (
              <>
                {scene.title} ({scene.reference}) · coming soon
              </>
            )
          ) : null}
        </footer>
      </blockquote>
    );
  };

  const pager =
    pages > 1 ? (
      <div className="gd-pager" data-testid="gd-pager">
        <button type="button" className="gd-page-btn" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} data-testid="gd-prev">
          Previous
        </button>
        <span className="gd-page-label" aria-live="polite">
          {start + 1}–{Math.min(start + perPage, list.length)} of {list.length}
        </span>
        <button type="button" className="gd-page-btn" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} data-testid="gd-next">
          Next
        </button>
      </div>
    ) : null;

  const sectionBody = (id: SectionId) =>
    id === "learn" ? (
      <ul className="gd-objectives">
        {objectives.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
    ) : (
      <>
        <div className="gd-prompts" data-count={shown.length}>
          {shown.map(renderPrompt)}
        </div>
        {pager}
      </>
    );

  return (
    <section
      id={embedded ? undefined : "hub-discuss"}
      className={`hub-section hub-discuss gd${open ? " is-open" : ""}`}
      aria-labelledby="hub-discuss-heading"
      data-gd-section={chosen ?? ""}
    >
      <div className="discuss-head">
        {!embedded ? (
          /* The whole header row is the toggle, so tapping the "Go Deeper" title itself opens the
             prompts. On ultra-wide the title and the old right-edge button sat ~3000px apart, and
             tapping the title did nothing (Barry, Dec 18, 2026). */
          <button
            type="button"
            className="discuss-head-toggle"
            aria-expanded={open}
            aria-controls="hub-discuss-body"
            onClick={toggleOpen}
          >
            <h2 id="hub-discuss-heading">Go Deeper</h2>
            <span className="discuss-toggle" aria-hidden="true">
              {open ? "Hide prompts" : "Show prompts"}
            </span>
            <ExpandMark expanded={open} />
          </button>
        ) : (
          <h2 id="hub-discuss-heading">Go Deeper</h2>
        )}
      </div>
      {!open && !embedded ? (
        <p className="gd-closed-meta">{plural(total, "question or point", "questions and points")} for talking about the story.</p>
      ) : null}
      {open && (
        <div id="hub-discuss-body" className="gd-body" ref={bodyRef}>
          <p className="muted gd-lede">These short prompts are for talking about the story. They are not a quiz.</p>
          <div className="gd-layout">
            <div className="gd-sections" role="list">
              {sections.map((s) => {
                const isOpen = wide ? wideCurrent === s.id : chosen === s.id;
                const panelId = `${uid}-gd-${s.id}`;
                return (
                  <div key={s.id} className={`gd-section${isOpen ? " is-open" : ""}`} role="listitem" data-testid={`gd-section-${s.id}`}>
                    <button
                      type="button"
                      className="gd-section-toggle"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => pick(s.id, wide)}
                    >
                      <span className="gd-section-text">
                        <span className="gd-section-title">{s.title}</span>
                        <span className="gd-section-meta">{s.meta}</span>
                      </span>
                      <ExpandMark expanded={isOpen} />
                    </button>
                    {isOpen ? (
                      <div id={panelId} className="gd-section-body gd-inline">
                        {sectionBody(s.id)}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="gd-pane" data-testid="gd-pane">
              {wideCurrent ? (
                <>
                  <h3 className="gd-pane-title">{sections.find((s) => s.id === wideCurrent)?.title}</h3>
                  {sectionBody(wideCurrent)}
                </>
              ) : (
                <p className="muted">Choose a group to read its questions.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
