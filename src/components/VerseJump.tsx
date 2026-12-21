"use client";

/**
 * Fast verse / chapter jump and keyword search (Barry, Dec 19, 2026).
 * A header "Jump" button (and a "Jump to a verse" button in the Book Switcher) opens a sheet:
 *  - type a reference ("Jn 3:16", "Ps 23:1", "1 Cor 13:4", "Gen 12") and press Go / Enter;
 *  - or tap Book -> Chapter -> optional Verse;
 *  - or type words ("shepherd") to see matching books, painted scenes, people, maps, curated passages and BSB verses.
 */
import { FROM_PARAM, VIA_PARAM, honoursFrom, joinTrail, originForLocation } from "@/lib/returnOriginPath";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  jumpBooks,
  jumpHref,
  parseJump,
  suggestBooks,
  type JumpBook,
} from "@/lib/verseJump";
import type { KeywordResults } from "@/lib/verseJumpTypes";
import { CrisisNote } from "@/components/feelingFinder/FeelingFinder";

interface JumpContextValue {
  open: (trigger: HTMLElement | null) => void;
  isOpen: boolean;
}

const JumpContext = createContext<JumpContextValue | null>(null);


/** Add ?from=<current page> (and ?via= its own origin) to a search result href when the destination honours it. */
function withSearchOrigin(href: string): string {
  if (typeof window === "undefined" || !honoursFrom(href)) return href;
  const target = new URL(href, window.location.origin);
  if (target.origin !== window.location.origin) return href;
  if (target.searchParams.has(FROM_PARAM) || target.searchParams.has("rail") || target.searchParams.has("railFrom")) return href;
  if (target.pathname === window.location.pathname) return href;
  const origin = originForLocation(window.location.pathname, window.location.search);
  if (!origin || originForLocation(target.pathname, target.search) === origin) return href;
  target.searchParams.set(FROM_PARAM, origin);
  const here = new URLSearchParams(window.location.search);
  const trail = joinTrail(here.get(FROM_PARAM), here.get(VIA_PARAM));
  if (trail && here.get(FROM_PARAM) !== origin) target.searchParams.set(VIA_PARAM, trail);
  return target.pathname + target.search + target.hash;
}

export function VerseJumpProvider({ built, children }: { built: string[]; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const open = useCallback((trigger: HTMLElement | null) => {
    triggerRef.current = trigger;
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    const trigger = triggerRef.current;
    window.setTimeout(() => {
      if (trigger && trigger.isConnected) trigger.focus();
    }, 0);
  }, []);
  const value = useMemo(() => ({ open, isOpen }), [open, isOpen]);
  return (
    <JumpContext.Provider value={value}>
      {children}
      {isOpen ? <VerseJumpSheet built={built} onClose={close} /> : null}
    </JumpContext.Provider>
  );
}

export function VerseJumpTrigger({ className, label = "Jump" }: { className?: string; label?: string }) {
  const ctx = useContext(JumpContext);
  if (!ctx) return null;
  return (
    <button
      type="button"
      className={["verse-jump-trigger", className].filter(Boolean).join(" ")}
      aria-label="Jump to a verse or search"
      aria-haspopup="dialog"
      aria-expanded={ctx.isOpen}
      data-testid="verse-jump-trigger"
      onClick={(e) => ctx.open(e.currentTarget)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" focusable="false">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span>{label}</span>
    </button>
  );
}

type Step = { kind: "books" } | { kind: "chapters"; book: JumpBook } | { kind: "verses"; book: JumpBook; chapter: number };

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

export function VerseJumpSheet({ built, onClose }: { built: string[]; onClose: () => void }) {
  const books = useMemo(() => jumpBooks(built), [built]);
  const [query, setQuery] = useState("");
  const [step, setStep] = useState<Step>({ kind: "books" });
  const [results, setResults] = useState<KeywordResults | null>(null);
  const [searching, setSearching] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseJump(query, books), [query, books]);
  const suggestions = useMemo(
    () => (parsed.kind === "reference" ? [] : suggestBooks(query, books)),
    [parsed.kind, query, books],
  );
  const keyword = parsed.kind === "keyword" ? parsed.query : "";
  const bookOnly = parsed.kind === "book" ? parsed.book : null;

  // Typing just a book name ("Romans") opens that book's chapter grid.
  useEffect(() => {
    if (bookOnly) setStep({ kind: "chapters", book: bookOnly });
  }, [bookOnly]);

  const pickBook = (book: JumpBook) => {
    setQuery("");
    setStep({ kind: "chapters", book });
  };

  // Keyword search runs on the server (the BSB text stays out of the page bundle).
  useEffect(() => {
    if (keyword.trim().length < 2 || /^\d+$/.test(keyword.trim())) {
      setResults(null);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const t = window.setTimeout(() => {
      fetch(`/api/verse-search?q=${encodeURIComponent(keyword)}`, { signal: controller.signal })
        .then((r) => (r.ok ? (r.json() as Promise<KeywordResults>) : null))
        .then((data) => {
          if (!controller.signal.aborted) {
            setResults(data);
            setSearching(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [keyword]);

  useEffect(() => {
    document.body.classList.add("verse-jump-open");
    // Phones: don't pop the keyboard over the tap picker; wide screens can type right away.
    if (window.matchMedia?.("(min-width: 720px)").matches) inputRef.current?.focus();
    else dialogRef.current?.focus();
    return () => document.body.classList.remove("verse-jump-open");
  }, []);

  const go = useCallback(
    (href: string) => {
      onClose();
      const [path, hash] = href.split("#");
      const here = window.location.pathname;
      if (hash && path === here) {
        // Same chapter: change the hash so the reader scrolls to and marks the verse.
        if (window.location.hash === `#${hash}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
        else window.location.hash = hash;
        return;
      }
      // Full navigation so the chapter loads fresh at #vN and scrolls to the verse.
      // Back-navigation rule: remember the page the search was opened from, so Back returns there.
      window.location.assign(withSearchOrigin(href));
    },
    [onClose],
  );

  
function firstKeywordHref(data: KeywordResults | null): string | null {
  if (!data) return null;
  if (data.scenes.length > 0) return data.scenes[0]!.href;
  if (data.people && data.people.length > 0) return data.people[0]!.href;
  if (data.maps && data.maps.length > 0) return data.maps[0]!.href;
  if (data.topics && data.topics.length > 0) return data.topics[0]!.href;
  if (data.passages && data.passages.length > 0) return data.passages[0]!.href;
  if (data.verses.length > 0) return data.verses[0]!.href;
  return null;
}

  const topKeywordHref = parsed.kind === "keyword" ? firstKeywordHref(results) : null;
  const canSubmitKeyword = parsed.kind === "keyword" && (Boolean(topKeywordHref) || suggestions.length > 0 || keyword.length >= 2);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (parsed.kind === "reference") {
      go(parsed.target.href);
    } else if (parsed.kind === "book") {
      pickBook(parsed.book);
    } else if (parsed.kind === "keyword") {
      if (topKeywordHref) {
        go(topKeywordHref);
        return;
      }
      if (suggestions.length > 0) {
        pickBook(suggestions[0]!);
        return;
      }
      if (keyword.length >= 2) {
        fetch(`/api/verse-search?q=${encodeURIComponent(keyword)}`)
          .then((r) => (r.ok ? (r.json() as Promise<KeywordResults>) : null))
          .then((data) => {
            if (!data) return;
            setResults(data);
            const href = firstKeywordHref(data);
            if (href) go(href);
          })
          .catch(() => {});
      }
    }
  };

  // ArrowDown from the search box moves to the first result; ArrowUp/ArrowDown walk the results;
  // ArrowUp from the first result returns to the search box. Tab order is unchanged.
  const onResultsKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const root = dialogRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(".verse-jump-results button:not([disabled])"));
    if (items.length === 0) return;
    const active = document.activeElement as HTMLElement | null;
    if (active === inputRef.current) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        items[0]!.focus();
      }
      return;
    }
    const i = active ? items.indexOf(active) : -1;
    if (i < 0) return;
    e.preventDefault();
    if (e.key === "ArrowDown") items[Math.min(i + 1, items.length - 1)]!.focus();
    else if (i === 0) inputRef.current?.focus();
    else items[i - 1]!.focus();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      onResultsKeyDown(e);
      return;
    }
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = focusableIn(dialogRef.current);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const typing = query.trim().length > 0;
  const ot = books.filter((b) => b.number <= 39);
  const nt = books.filter((b) => b.number > 39);

  const bookGrid = (list: JumpBook[], label: string) => (
    <section className="verse-jump-group" aria-label={label}>
      <h4 className="verse-jump-section">{label}</h4>
      <ul className="verse-jump-books">
        {list.map((b) => (
          <li key={b.slug}>
            <button
              type="button"
              className="verse-jump-book"
              data-testid={`verse-jump-book-${b.slug}`}
              onClick={() => pickBook(b)}
            >
              {b.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="verse-jump-root" data-testid="verse-jump-root">
      <div className="verse-jump-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="verse-jump"
        role="dialog"
        aria-modal="true"
        aria-labelledby="verse-jump-title"
        tabIndex={-1}
        data-testid="verse-jump"
        onKeyDown={onKeyDown}
      >
        <div className="verse-jump-handle" aria-hidden="true" />
        <div className="verse-jump-head">
          <h2 id="verse-jump-title" className="verse-jump-title">
            Jump to a verse
          </h2>
          <button type="button" className="verse-jump-close" onClick={onClose} aria-label="Close jump" data-testid="verse-jump-close">
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <form className="verse-jump-form" role="search" onSubmit={onSubmit}>
          <label htmlFor="verse-jump-input" className="sr-only">
            Type a reference like John 3:16, or words to search
          </label>
          <input
            ref={inputRef}
            id="verse-jump-input"
            className="verse-jump-input"
            type="search"
            inputMode="search"
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="John 3:16, forgiveness, or a word"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="verse-jump-input"
          />
          <button
            type="submit"
            className="verse-jump-go"
            disabled={parsed.kind !== "reference" && parsed.kind !== "book" && !canSubmitKeyword}
            data-testid="verse-jump-go"
          >
            Go
          </button>
        </form>

        <div className="verse-jump-body">
          {typing ? (
            <div className="verse-jump-results" aria-live="polite" data-testid="verse-jump-results">
              {parsed.kind === "reference" ? (
                <button
                  type="button"
                  className="verse-jump-hit is-primary"
                  onClick={() => go(parsed.target.href)}
                  data-testid="verse-jump-target"
                >
                  <span className="verse-jump-hit-title">Go to {parsed.target.label}</span>
                  <span className="verse-jump-hit-sub">
                    {parsed.target.verse ? "Opens the chapter at this verse" : "Opens the chapter"}
                  </span>
                </button>
              ) : null}
              {parsed.kind === "invalid" ? (
                <p className="verse-jump-note" data-testid="verse-jump-invalid">
                  {parsed.message}
                </p>
              ) : null}
              {parsed.kind === "book" ? (
                <button
                  type="button"
                  className="verse-jump-hit is-primary"
                  onClick={() => pickBook(parsed.book)}
                  data-testid="verse-jump-book-match"
                >
                  <span className="verse-jump-hit-title">{parsed.book.name}</span>
                  <span className="verse-jump-hit-sub">Choose a chapter</span>
                </button>
              ) : null}
              {suggestions.length > 0 && parsed.kind !== "book" ? (
                <section aria-label="Books" className="verse-jump-suggest">
                  <h3 className="verse-jump-section">Books</h3>
                  <ul className="verse-jump-chips">
                    {suggestions.map((b) => (
                      <li key={b.slug}>
                        <button type="button" className="verse-jump-chip" onClick={() => pickBook(b)} data-testid={`verse-jump-suggest-${b.slug}`}>
                          {b.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {parsed.kind === "keyword" ? (
                <>
                  {results?.crisis ? (
                    <div className="verse-jump-crisis" data-testid="verse-jump-crisis">
                      <CrisisNote passages={results.crisisPassages ?? []} bridge={results.crisisBridge} />
                    </div>
                  ) : null}
                  {results && results.scenes.length > 0 ? (
                    <section aria-label="Painted scenes">
                      <h3 className="verse-jump-section">Painted scenes</h3>
                      <ul className="verse-jump-list">
                        {results.scenes.map((s) => (
                          <li key={s.id}>
                            <button type="button" className="verse-jump-hit" onClick={() => go(s.href)} data-testid={`verse-jump-scene-${s.id}`}>
                              <span className="verse-jump-hit-title">{s.title}</span>
                              <span className="verse-jump-hit-sub">{s.reference}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {results && (results.people?.length ?? 0) > 0 ? (
                    <section aria-label="People" data-testid="verse-jump-people">
                      <h3 className="verse-jump-section">People</h3>
                      <ul className="verse-jump-list">
                        {results.people.map((person) => (
                          <li key={person.id}>
                            <button type="button" className="verse-jump-hit" onClick={() => go(person.href)} data-testid={"verse-jump-person-" + person.id.replace("/", "-")}>
                              <span className="verse-jump-hit-title">{person.name}</span>
                              <span className="verse-jump-hit-sub">{person.book}{person.role ? " \u00b7 " + person.role : ""}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {results && (results.maps?.length ?? 0) > 0 ? (
                    <section aria-label="Maps" data-testid="verse-jump-maps">
                      <h3 className="verse-jump-section">Maps</h3>
                      <ul className="verse-jump-list">
                        {results.maps.map((m) => (
                          <li key={m.id}>
                            <button type="button" className="verse-jump-hit" onClick={() => go(m.href)} data-testid={"verse-jump-map-" + m.id.split("/").join("-")}>
                              <span className="verse-jump-hit-title">{m.title}</span>
                              <span className="verse-jump-hit-sub">{m.detail}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {results && (results.passages?.length ?? 0) > 0 ? (
                    <section aria-label="Curated passages" className="verse-jump-passages" data-testid="verse-jump-passages">
                      <h3 className="verse-jump-section">Curated passages</h3>
                      <ul className="verse-jump-list">
                        {results.passages.map((c) => (
                          <li key={c.id}>
                            <button type="button" className="verse-jump-hit" onClick={() => go(c.href)} data-testid={"verse-jump-passage-" + c.id}>
                              <span className="verse-jump-hit-title">{c.title}</span>
                              <span className="verse-jump-hit-sub">
                                {c.reference}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {results && (results.topics?.length ?? 0) > 0 ? (
                    <section aria-label="Topics and subjects" data-testid="verse-jump-topics">
                      <h3 className="verse-jump-section">Topics &amp; subjects</h3>
                      <ul className="verse-jump-list">
                        {results.topics!.map((t) => (
                          <li key={t.slug}>
                            <button
                              type="button"
                              className="verse-jump-hit"
                              onClick={() => go(t.href)}
                              data-testid={"verse-jump-topic-" + t.slug}
                            >
                              <span className="verse-jump-hit-title">{t.title}</span>
                              <span className="verse-jump-hit-sub">
                                {t.refCount} {t.refCount === 1 ? "reference" : "references"}
                                {t.openBookRefCount > 0 ? " · " + t.openBookRefCount + " in open books" : ""}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {results && results.verses.length > 0 ? (
                    <section aria-label="Verses">
                      <h3 className="verse-jump-section">
                        Verses{results.verseTotal > results.verses.length ? ` (first ${results.verses.length} of ${results.verseTotal})` : ""}
                      </h3>
                      <ul className="verse-jump-list">
                        {results.verses.map((v) => (
                          <li key={v.href + v.label}>
                            <button type="button" className="verse-jump-hit" onClick={() => go(v.href)} data-testid="verse-jump-verse-hit">
                              <span className="verse-jump-hit-title">{v.label}</span>
                              <span className="verse-jump-hit-text">{v.text}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {searching ? <p className="verse-jump-note">Searching…</p> : null}
                  {!searching &&
                  results &&
                  results.scenes.length === 0 &&
                  (results.people?.length ?? 0) === 0 &&
                  (results.maps?.length ?? 0) === 0 &&
                  (results.passages?.length ?? 0) === 0 &&
                  (results.topics?.length ?? 0) === 0 &&
                  results.verses.length === 0 &&
                  suggestions.length === 0 ? (
                    <p className="verse-jump-note" data-testid="verse-jump-none">
                      Nothing matched “{keyword}”. Try a reference like John 3:16, or another word.
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

          {!typing || parsed.kind === "book" ? (
            <div className="verse-jump-picker" data-testid="verse-jump-picker" data-step={step.kind}>
              {step.kind === "books" ? (
                <>
                  <p className="verse-jump-or">Or tap a book, then a chapter</p>
                  {bookGrid(ot, "Old Testament")}
                  {bookGrid(nt, "New Testament")}
                </>
              ) : null}
              {step.kind === "chapters" ? (
                <>
                  <div className="verse-jump-step-head">
                    <button type="button" className="verse-jump-back" onClick={() => setStep({ kind: "books" })} data-testid="verse-jump-back">
                      ← Books
                    </button>
                    <h3 className="verse-jump-step-title">{step.book.name}</h3>
                    <button type="button" className="verse-jump-open" onClick={() => go(jumpHref(step.book, 1))} data-testid="verse-jump-open-book">
                      Open chapter 1
                    </button>
                  </div>
                  <ul className="verse-jump-numbers" aria-label={`${step.book.name} chapters`}>
                    {step.book.chapterVerses.map((_, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          className="verse-jump-number"
                          data-testid={`verse-jump-chapter-${i + 1}`}
                          aria-label={`${step.book.name} ${i + 1}`}
                          onClick={() =>
                            step.book.chapterVerses.length === 1
                              ? setStep({ kind: "verses", book: step.book, chapter: 1 })
                              : setStep({ kind: "verses", book: step.book, chapter: i + 1 })
                          }
                        >
                          {i + 1}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {step.kind === "verses" ? (
                <>
                  <div className="verse-jump-step-head">
                    <button
                      type="button"
                      className="verse-jump-back"
                      onClick={() => setStep({ kind: "chapters", book: step.book })}
                      data-testid="verse-jump-back"
                    >
                      ← Chapters
                    </button>
                    <h3 className="verse-jump-step-title">
                      {step.book.name} {step.book.chapterVerses.length === 1 ? "" : step.chapter}
                    </h3>
                    <button
                      type="button"
                      className="verse-jump-open"
                      onClick={() => go(jumpHref(step.book, step.chapter))}
                      data-testid="verse-jump-open-chapter"
                    >
                      Open chapter
                    </button>
                  </div>
                  <p className="verse-jump-or">Tap a verse, or open the whole chapter</p>
                  <ul className="verse-jump-numbers" aria-label="Verses">
                    {Array.from({ length: step.book.chapterVerses[step.chapter - 1] ?? 0 }, (_, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          className="verse-jump-number"
                          data-testid={`verse-jump-verse-${i + 1}`}
                          aria-label={`Verse ${i + 1}`}
                          onClick={() => go(jumpHref(step.book, step.chapter, i + 1))}
                        >
                          {i + 1}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
