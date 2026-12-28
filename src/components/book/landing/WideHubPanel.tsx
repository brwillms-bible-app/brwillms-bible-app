"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PageBack } from "@/components/PageBack";
import { homeFallback } from "@/lib/returnOrigin";
import { groupForHash } from "@/lib/bookLanding";
import { ReadContinueButton } from "./ReadContinueButton";
import { artSrcSet } from "@/lib/artSrcSet";

/**
 * Wide / ultra-wide (>= 1200px) left control panel for Book Hubs (Barry approved, Dec 28, 2026).
 * The panel and the one-view-at-a-time right canvas are styled only inside min-width: 1200px
 * (src/app/wide-left-panel.css); below 1200px the panel is display:none and the hub is unchanged.
 * Each view keeps its own hash (#chapters, #scenes, #people, #maps, #timeline, #promises,
 * #commandments, #quiz, #about, #deeper) so refresh, Back, and old links open the same view.
 */
export type HubView =
  | "chapters"
  | "scenes"
  | "people"
  | "maps"
  | "timeline"
  | "promises"
  | "commandments"
  | "quiz"
  | "about"
  | "deeper";


/**
 * Wide Maps view: one map at a time. The overview map (with its own switcher) is the first choice; extra map
 * pictures stacked below it in the bare media list become further choices. Phone never runs this.
 */
function setupWideMapChooser(group: HTMLElement): () => void {
  const extras = Array.from(group.querySelectorAll<HTMLElement>('.book-media.is-bare .book-media-item[data-kind="map"]'));
  const overview = group.querySelector<HTMLElement>(".hub-map");
  if (extras.length === 0) return () => {};
  const chooser = document.createElement("div");
  chooser.className = "wide-map-chooser";
  chooser.setAttribute("role", "group");
  chooser.setAttribute("aria-label", "Choose a map");
  chooser.setAttribute("data-testid", "wide-map-chooser");
  const choices: { label: string; show: () => void }[] = [];
  if (overview) {
    choices.push({
      label: "Journey maps",
      show: () => {
        overview.hidden = false;
        extras.forEach((el) => (el.hidden = true));
      },
    });
  }
  extras.forEach((el, i) => {
    const title = el.querySelector("h3")?.textContent?.trim() || "Map " + (i + 1);
    choices.push({
      label: title,
      show: () => {
        if (overview) overview.hidden = true;
        extras.forEach((other) => (other.hidden = other !== el));
      },
    });
  });
  const buttons = choices.map((choice, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "wide-map-choice";
    b.textContent = choice.label;
    b.addEventListener("click", () => {
      choice.show();
      buttons.forEach((other, j) => {
        other.classList.toggle("is-active", i === j);
        other.setAttribute("aria-pressed", i === j ? "true" : "false");
      });
    });
    chooser.appendChild(b);
    return b;
  });
  group.insertBefore(chooser, group.firstChild);
  buttons[0]?.click();
  return () => {
    chooser.remove();
    extras.forEach((el) => (el.hidden = false));
    if (overview) overview.hidden = false;
  };
}


/**
 * Barry (Dec 28, 2026, 12:54 PM CT): wide/ultra-wide pages should not scroll if at all possible.
 * On wide hubs the outer page is locked to the viewport; a long list (Psalms' 150 chapters, large scene or
 * people galleries) is split into pages with a Prev / page / Next pager instead of scrolling.
 */
const PAGER_LISTS = ".landing-chapter-cards, .landing-scenes, .landing-people, .landing-other-cards, .wide-promise-cards";

function pagerItems(list: HTMLElement): HTMLElement[] {
  return Array.from(list.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
}

function fitList(list: HTMLElement, canvas: HTMLElement) {
  const items = pagerItems(list);
  items.forEach((it) => it.classList.remove("wide-page-hidden"));
  let pager = list.nextElementSibling instanceof HTMLElement && list.nextElementSibling.classList.contains("wide-pager") ? list.nextElementSibling : null;
  if (items.length === 0 || list.offsetParent === null) {
    pager?.remove();
    return;
  }
  const canvasRect = canvas.getBoundingClientRect();
  const limit = canvasRect.bottom - 8;
  const listRect = list.getBoundingClientRect();
  const last = items[items.length - 1].getBoundingClientRect();
  // Everything below this list inside the canvas (e.g. other cards under People, scenes under short-book chapters).
  // Content that follows this list inside the canvas (other cards under People, scenes under short-book chapters).
  let below = 0;
  canvas.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (el === list || list.contains(el) || el.contains(list) || el.classList.contains("wide-pager") || el.closest(".wide-pager")) return;
    if (el.offsetParent === null) return;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top >= listRect.bottom - 2) below = Math.max(below, r.bottom - listRect.bottom);
  });
  if (last.bottom + below <= limit && canvas.scrollHeight <= canvas.clientHeight + 1) {
    pager?.remove();
    delete list.dataset.widePage;
    return;
  }
  const first = items[0].getBoundingClientRect();
  const rowTops: number[] = [];
  items.forEach((it) => {
    const t = Math.round(it.getBoundingClientRect().top);
    if (!rowTops.some((x) => Math.abs(x - t) < 4)) rowTops.push(t);
  });
  const perRow = Math.max(1, items.filter((it) => Math.abs(Math.round(it.getBoundingClientRect().top) - rowTops[0]) < 4).length);
  const rowH = rowTops.length > 1 ? rowTops[1] - rowTops[0] : first.height + 12;
  const avail = limit - listRect.top - below - 56; // room for the pager row
  const rows = Math.max(1, Math.floor(avail / Math.max(1, rowH)));
  const perPage = Math.max(perRow, rows * perRow);
  const pages = Math.ceil(items.length / perPage);
  if (pages <= 1) {
    pager?.remove();
    return;
  }
  let page = Math.min(pages - 1, Math.max(0, Number(list.dataset.widePage ?? "0") || 0));
  const apply = () => {
    items.forEach((it, i) => it.classList.toggle("wide-page-hidden", i < page * perPage || i >= (page + 1) * perPage));
    list.dataset.widePage = String(page);
    if (pager) {
      const label = pager.querySelector(".wide-pager-label");
      if (label) label.textContent = "Page " + (page + 1) + " of " + pages;
      const prev = pager.querySelector<HTMLButtonElement>(".wide-pager-prev");
      const next = pager.querySelector<HTMLButtonElement>(".wide-pager-next");
      if (prev) prev.disabled = page === 0;
      if (next) next.disabled = page >= pages - 1;
    }
  };
  if (!pager) {
    pager = document.createElement("nav");
    pager.className = "wide-pager";
    pager.setAttribute("aria-label", "Pages");
    pager.setAttribute("data-testid", "wide-pager");
    pager.innerHTML =
      '<button type="button" class="wide-pager-prev">← Previous page</button><span class="wide-pager-label" aria-live="polite"></span><button type="button" class="wide-pager-next">Next page →</button>';
    list.insertAdjacentElement("afterend", pager);
  }
  const p = pager;
  (p.querySelector(".wide-pager-prev") as HTMLButtonElement).onclick = () => {
    page = Math.max(0, page - 1);
    apply();
  };
  (p.querySelector(".wide-pager-next") as HTMLButtonElement).onclick = () => {
    page = Math.min(pages - 1, page + 1);
    apply();
  };
  apply();
}

let fitting = false;
function fitWideHub() {
  if (!window.matchMedia("(min-width: 1200px)").matches) return;
  if (fitting) return;
  fitting = true;
  try {
    fitWideHubInner();
  } finally {
    window.setTimeout(() => {
      fitting = false;
    }, 0);
  }
}
function fitWideHubInner() {
  const root = document.querySelector<HTMLElement>(".book-landing");
  if (!root) return;
  const view = root.getAttribute("data-wide-view") ?? "chapters";
  const canvases: HTMLElement[] = [];
  if (view === "about") canvases.push(...Array.from(root.querySelectorAll<HTMLElement>(":scope > .landing-about")));
  else if (view === "deeper") canvases.push(...Array.from(root.querySelectorAll<HTMLElement>(":scope > .hub-discuss")));
  else if (view === "promises") canvases.push(...Array.from(root.querySelectorAll<HTMLElement>(":scope > .wide-hub-promises")));
  else canvases.push(...Array.from(root.querySelectorAll<HTMLElement>(":scope > .landing-checklist")));
  canvases.forEach((canvas) => {
    canvas.querySelectorAll<HTMLElement>(PAGER_LISTS).forEach((list) => fitList(list, canvas));
  });
}

export const HUB_VIEW_EVENT = "emmaus:hub-view";

const EXTRA_HASHES: Record<string, HubView> = {
  promises: "promises",
  about: "about",
  deeper: "deeper",
  "go-deeper": "deeper",
  "hub-discuss": "deeper",
};

export function hubViewForHash(hash: string, available: readonly HubView[]): HubView {
  const key = hash.replace(/^#/, "").toLowerCase();
  let view: HubView | undefined = EXTRA_HASHES[key];
  if (!view) {
    const group = groupForHash(key) as HubView | undefined;
    if (group) view = group;
  }
  if (view && available.includes(view)) return view;
  return "chapters";
}

export interface HubPanelItem {
  id: HubView;
  label: string;
  count?: string;
}

export function WideHubPanel({
  slug,
  bookName,
  items,
  shortBook,
  art,
}: {
  slug: string;
  bookName: string;
  items: HubPanelItem[];
  shortBook: boolean;
  art?: { src: string; title: string };
}) {
  const available = useMemo(() => items.map((i) => i.id), [items]);
  const [view, setView] = useState<HubView>("chapters");

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".book-landing");
    const read = () => {
      const next = hubViewForHash(window.location.hash, available);
      setView(next);
    };
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
      root?.removeAttribute("data-wide-view");
    };
  }, [available]);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".book-landing");
    if (!root) return;
    const mapsCleanup: { current?: () => void } = {};
    root.setAttribute("data-wide-view", view);
    root.setAttribute("data-wide-short", shortBook ? "true" : "false");
    window.dispatchEvent(new CustomEvent(HUB_VIEW_EVENT, { detail: { view } }));
    // About and Go Deeper are collapsed blocks on the stacked hub; on the wide canvas they show open.
    if (window.matchMedia("(min-width: 1200px)").matches) {
      if (view === "about") root.querySelector<HTMLDetailsElement>("details.landing-about")?.setAttribute("open", "");
      if (view === "deeper") {
        const toggle = root.querySelector<HTMLButtonElement>(".hub-discuss .discuss-head-toggle");
        if (toggle && toggle.getAttribute("aria-expanded") === "false") toggle.click();
      }
      if (view === "maps" && window.matchMedia("(min-width: 1200px)").matches) {
      const group = root.querySelector<HTMLElement>("#landing-group-maps .landing-group-body");
      if (group && !group.querySelector(":scope > .wide-map-chooser")) mapsCleanup.current = setupWideMapChooser(group);
      else if (!group) {
        // The Maps group body mounts a moment later (it opens on demand); wait for it.
        const observer = new MutationObserver(() => {
          const body = root.querySelector<HTMLElement>("#landing-group-maps .landing-group-body");
          if (!body) return;
          observer.disconnect();
          if (!body.querySelector(":scope > .wide-map-chooser")) mapsCleanup.current = setupWideMapChooser(body);
        });
        observer.observe(root, { childList: true, subtree: true });
        mapsCleanup.current = () => observer.disconnect();
      }
    }
    // Old links scrolled the stacked page down to a group; the one-view canvas starts at the top.
      if (window.location.hash) window.scrollTo(0, 0);
    }
    return () => {
      mapsCleanup.current?.();
    };
  }, [view, shortBook]);

  // Fit long lists into pages so the wide hub never scrolls the outer page.
  useEffect(() => {
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        fitWideHub();
        // Images and late-mounted groups can change heights; settle once more.
        window.setTimeout(fitWideHub, 250);
      });
    };
    schedule();
    window.addEventListener("resize", schedule);
    window.addEventListener(HUB_VIEW_EVENT, schedule);
    window.addEventListener("hashchange", schedule);
    const root = document.querySelector<HTMLElement>(".book-landing");
    const mo = root ? new MutationObserver((records) => {
      if (records.every((r) => (r.target as HTMLElement).closest?.(".wide-pager") || (r.target as HTMLElement).classList?.contains("wide-pager"))) return;
      schedule();
    }) : null;
    if (root && mo) mo.observe(root, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(HUB_VIEW_EVENT, schedule);
      window.removeEventListener("hashchange", schedule);
      mo?.disconnect();
    };
  }, [view]);

  const onPick = (id: HubView) => {
    if (window.location.hash !== "#" + id) {
      window.history.pushState(null, "", "#" + id);
    }
    setView(id);
    window.dispatchEvent(new CustomEvent(HUB_VIEW_EVENT, { detail: { view: id } }));
    window.scrollTo(0, 0);
  };

  return (
    <nav className="wide-hub-panel" aria-label={bookName + " sections"} data-testid="wide-hub-panel">
      <div className="wide-hub-back">
        <PageBack fallback={homeFallback()} selfPath={"/book/" + slug} />
      </div>
      {art ? (
        <figure className="wide-hub-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art.src} srcSet={artSrcSet(art.src)} sizes="360px" decoding="async" alt={"Illustration: " + art.title} />
        </figure>
      ) : null}
      <p className="wide-hub-book">{bookName}</p>
      <ReadContinueButton slug={slug} bookName={bookName} />
      <p className="wide-hub-panel-title">In this book</p>
      <ul className="wide-hub-switch">
        {items.map((item) => {
          const active = item.id === view;
          return (
            <li key={item.id}>
              <a
                href={"#" + item.id}
                className={"wide-hub-switch-btn" + (active ? " is-active" : "")}
                aria-current={active ? "true" : undefined}
                data-testid={"wide-hub-switch-" + item.id}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onPick(item.id);
                }}
              >
                <span className="wide-hub-switch-label">{item.label}</span>
                {item.count ? <span className="wide-hub-switch-count">{item.count}</span> : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Wide-only Promises view: the book's existing promise cards (nothing new is invented). */
export function WidePromisesView({ bookName, children }: { bookName: string; children: ReactNode }) {
  return (
    <section className="wide-hub-promises" aria-labelledby="wide-hub-promises-heading" data-testid="wide-hub-promises">
      <h2 id="wide-hub-promises-heading" className="landing-h2">Promises in {bookName}</h2>
      {children}
    </section>
  );
}
