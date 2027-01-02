"use client";

import { ExpandMark } from "@/components/ExpandMark";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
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
  const [cursor, setCursor] = useState(0);
  const [measured, setMeasured] = useState<{ key: SectionId; cols: number; starts: number[] } | null>(null);
  const paneRef = useRef<HTMLDivElement>(null);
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
    // On wide screens the left panel chooses the Go Deeper view; its heading always stays open.
    if (!embedded && window.matchMedia("(min-width: 1200px)").matches) {
      setOpen(true);
      return;
    }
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

  // Prompts per page: 3 on phones, 4 on tablets. Wide screens measure the pane and pack each page to fit.
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setWide(w >= 1200);
      if (w < 768) return setPerPage(3);
      if (w < 1200) return setPerPage(4);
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
    sections.push({ id: "book", title: "Whole-book questions", meta: plural(bookLevel.length, "question", "questions") });
  if (perScene.length > 0)
    sections.push({ id: "scenes", title: "Questions for each scene", meta: `${plural(perScene.length, "question", "questions")}, in story order` });
  const first = sections[0]?.id ?? null;
  const chosen: SectionId | null =
    active === "auto" ? first : active === "none" ? null : sections.some((s) => s.id === active) ? active : first;
  const wideCurrent: SectionId | null = chosen;
  const list = wideCurrent === "scenes" ? perScene : wideCurrent === "book" ? bookLevel : [];

  useLayoutEffect(() => {
    if (!wide || !open || !wideCurrent) return;
    const pane = paneRef.current;
    if (!pane) return;
    const key = wideCurrent;
    const items = key === "scenes" ? perScene : key === "book" ? bookLevel : [];
    const measure = () => {
      if (!pane.isConnected) return;
      const ps = getComputedStyle(pane);
      const width = pane.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
      const height = pane.clientHeight - parseFloat(ps.paddingTop) - parseFloat(ps.paddingBottom);
      if (width <= 0 || height <= 0) return;
      const title = pane.querySelector<HTMLElement>(".gd-pane-title");
      let titleH = 0;
      if (title) {
        const ts = getComputedStyle(title);
        titleH = title.getBoundingClientRect().height + parseFloat(ts.marginTop) + parseFloat(ts.marginBottom);
      }
      // Laptops keep one or two readable columns; wider panes use the extra width.
      const gap = 8;
      const maxCols = width >= 2000 ? 4 : width >= 1150 ? 3 : width >= 700 ? 2 : 1;
      const temp = document.createElement("div");
      temp.className = "gd-measure";
      temp.setAttribute("aria-hidden", "true");
      for (const item of items) {
        const card = document.createElement("blockquote");
        card.className = "discuss-prompt";
        const text = document.createElement("p");
        text.textContent = item.prompt;
        const footer = document.createElement("footer");
        const scene = item.sceneId ? sceneById.get(item.sceneId) : undefined;
        if (item.scope === "book" || !item.sceneId) {
          footer.append(document.createTextNode(bookName));
        } else if (scene) {
          if (scene.status === "built") {
            const link = document.createElement("a");
            link.href = "#";
            link.textContent = scene.title;
            footer.append(link, document.createTextNode(" · " + scene.reference));
          } else {
            footer.append(document.createTextNode(scene.title + " (" + scene.reference + ") · coming soon"));
          }
        }
        card.append(text, footer);
        temp.appendChild(card);
      }
      pane.appendChild(temp);
      const available = height - titleH - 4;
      // Try each readable column count and keep the one that needs the fewest pages.
      let cols = maxCols;
      let starts: number[] = [];
      for (let candidate = maxCols; candidate >= 1; candidate--) {
        const colW = (width - gap * (candidate - 1)) / candidate;
        if (candidate > 1 && colW < 340) continue;
        temp.style.width = colW + "px";
        const heights = Array.from(temp.children).map((c) => Math.ceil((c as HTMLElement).getBoundingClientRect().height));
        const pack = (space: number): number[] => {
          const out = [0];
          let used = 0;
          let inPage = 0;
          for (let i = 0; i < heights.length; i += candidate) {
            const last = Math.min(heights.length, i + candidate);
            const row = Math.max(...heights.slice(i, last));
            const need = row + (inPage > 0 ? gap : 0);
            if (inPage > 0 && (used + need > space || inPage + (last - i) > 16)) {
              out.push(i);
              used = row;
              inPage = last - i;
            } else {
              used += need;
              inPage += last - i;
            }
          }
          return out;
        };
        let candidateStarts = pack(available);
        if (candidateStarts.length > 1) candidateStarts = pack(available - 56);
        if (starts.length === 0 || candidateStarts.length < starts.length) {
          cols = candidate;
          starts = candidateStarts;
        }
      }
      temp.remove();
      setMeasured((prev) =>
        prev && prev.key === key && prev.cols === cols && prev.starts.join(",") === starts.join(",")
          ? prev
          : { key, cols, starts },
      );
    };
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(pane);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
    // The list is derived from prompts and scenes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, open, wideCurrent, prompts, scenes, bookName]);

  // Short wide screens: bring the selected Go Deeper entry into view inside the left panel only.
  useEffect(() => {
    if (!wide || embedded) return;
    const reveal = () => {
      const root = document.querySelector<HTMLElement>(".book-landing");
      if (!root || root.getAttribute("data-wide-view") !== "deeper") return;
      const panel = root.querySelector<HTMLElement>(".wide-hub-panel");
      const active = panel?.querySelector<HTMLElement>(".wide-hub-switch-btn.is-active");
      if (!panel || !active) return;
      const pr = panel.getBoundingClientRect();
      const ar = active.getBoundingClientRect();
      if (ar.bottom > pr.bottom - 4) panel.scrollTop += ar.bottom - pr.bottom + 12;
      else if (ar.top < pr.top) panel.scrollTop -= pr.top - ar.top + 8;
    };
    const root = document.querySelector<HTMLElement>(".book-landing");
    const timer = window.setTimeout(reveal, 50);
    const observer = new MutationObserver(reveal);
    if (root) observer.observe(root, { attributes: true, attributeFilter: ["data-wide-view"] });
    window.addEventListener("resize", reveal);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("resize", reveal);
    };
  }, [wide, embedded]);

  const useMeasured = wide && measured !== null && measured.key === wideCurrent;
  const pageStarts: number[] = [];
  if (useMeasured && measured) pageStarts.push(...measured.starts);
  else for (let i = 0; i < Math.max(1, list.length); i += perPage) pageStarts.push(i);
  if (pageStarts.length === 0) pageStarts.push(0);
  let safePage = 0;
  for (let i = 0; i < pageStarts.length; i++) if (pageStarts[i] <= cursor) safePage = i;
  const pages = pageStarts.length;
  const start = pageStarts[safePage];
  const end = safePage + 1 < pages ? pageStarts[safePage + 1] : list.length;
  const shown = list.slice(start, end);

  const pick = (id: SectionId) => {
    setActive(chosen === id ? "none" : id);
    setCursor(0);
  };

  const turnPage = (e: MouseEvent<HTMLButtonElement>, next: number) => {
    const section = e.currentTarget.closest<HTMLElement>(".gd-section");
    setCursor(pageStarts[next] ?? 0);
    if (!wide && section) {
      requestAnimationFrame(() => {
        if (section.getBoundingClientRect().top < 0) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          section.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
        }
      });
    }
  };

  const renderPrompt = (p: DiscussionPrompt) => {
    const scene = p.sceneId ? sceneById.get(p.sceneId) : undefined;
    const isBook = p.scope === "book" || !p.sceneId;
    return (
      <blockquote key={p.id} className="discuss-prompt">
        <p>{p.prompt}</p>
        <footer>
          {isBook ? (
            bookName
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
        <button type="button" className="gd-page-btn" disabled={safePage === 0} onClick={(e) => turnPage(e, safePage - 1)} data-testid="gd-prev">
          Previous
        </button>
        <span className="gd-page-label" aria-live="polite">
          {start + 1 === end ? String(start + 1) : (start + 1) + "–" + end} of {list.length}
        </span>
        <button type="button" className="gd-page-btn" disabled={safePage >= pages - 1} onClick={(e) => turnPage(e, safePage + 1)} data-testid="gd-next">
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
        <div className="gd-prompts" data-count={shown.length} style={useMeasured && measured ? { gridTemplateColumns: "repeat(" + measured.cols + ", minmax(0, 1fr))" } : undefined}>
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
        <p className="gd-closed-meta">{plural(prompts.length, "question", "questions")} for talking about the story.</p>
      ) : null}
      {open && (
        <div id="hub-discuss-body" className="gd-body" ref={bodyRef}>
          <p className="muted gd-lede">These short prompts are for talking about the story. They are not a quiz.</p>
          <div className="gd-layout">
            <div className="gd-sections" role="list">
              {sections.map((s) => {
                const isOpen = chosen === s.id;
                const panelId = `${uid}-gd-${s.id}`;
                return (
                  <div key={s.id} className={`gd-section${isOpen ? " is-open" : ""}`} role="listitem" data-testid={`gd-section-${s.id}`}>
                    <button
                      type="button"
                      className="gd-section-toggle"
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? (wide ? uid + "-gd-pane" : panelId) : undefined}
                      onClick={() => pick(s.id)}
                    >
                      <span className="gd-section-text">
                        <span className="gd-section-title">{s.title}</span>
                        <span className="gd-section-meta">{s.meta}</span>
                      </span>
                      <ExpandMark expanded={isOpen} />
                    </button>
                    {isOpen && !wide ? (
                      <div id={panelId} className="gd-section-body gd-inline">
                        {sectionBody(s.id)}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="gd-pane" id={wide ? uid + "-gd-pane" : undefined} data-testid="gd-pane" ref={paneRef}>
              {!wide ? null : wideCurrent ? (
                <>
                  <h3 className="gd-pane-title">{sections.find((s) => s.id === wideCurrent)?.title}</h3>
                  {sectionBody(wideCurrent)}
                </>
              ) : (
                <p className="muted">Choose a section on the left to read it.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
