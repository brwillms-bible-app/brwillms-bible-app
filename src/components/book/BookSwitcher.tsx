"use client";

/**
 * Quick book switcher: tap the book line in the header (or a book title) and a sheet opens with every
 * book. Built books open that book's landing page (/book/<slug>); unbuilt books are shown muted with a
 * "Coming" label and cannot be tapped. Phone: bottom sheet with an Old / New Testament switch.
 * Wide screen: a two-column dialog (Old Testament beside New). Names only, never Scripture text.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { readRecentBooks, recordRecentBook } from "@/lib/recentBooks";
import { VerseJumpTrigger } from "@/components/VerseJump";
import { ExpandMark } from "@/components/ExpandMark";
import { jumpBooks, jumpHref, type JumpBook } from "@/lib/verseJump";
import {
  SWITCHER_TESTAMENTS,
  bookSwitcherLabel,
  groupsForTestament,
  recentSwitcherBooks,
  slugForBookName,
  switcherHref,
  testamentOfSlug,
  type SwitcherBook,
  type SwitcherGroup,
  type Testament,
} from "@/lib/bookSwitcherHelpers";

interface SwitcherContextValue {
  isOpen: boolean;
  open: (trigger: HTMLElement | null) => void;
}

const SwitcherContext = createContext<SwitcherContextValue | null>(null);

const SWIPE_CLOSE_PX = 90;

/** Provides the picker to the whole page; the sheet itself mounts only while open. */
export function BookSwitcherProvider({
  groups,
  currentName,
  children,
}: {
  groups: SwitcherGroup[];
  /** The book the page is about (null on Home and other non-book pages). */
  currentName: string | null;
  children: ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  const open = useCallback((trigger: HTMLElement | null) => {
    triggerRef.current = trigger;
    setOpen(true);
  }, []);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) {
      const trigger = triggerRef.current;
      // After the sheet unmounts, hand focus back to the button that opened it.
      window.setTimeout(() => {
        if (trigger && trigger.isConnected) trigger.focus();
      }, 0);
    }
  }, []);

  // A route change (a book was chosen) closes the sheet without stealing focus from the new page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const value = useMemo(() => ({ isOpen, open }), [isOpen, open]);
  const currentSlug = slugForBookName(groups, currentName);

  return (
    <SwitcherContext.Provider value={value}>
      {children}
      {isOpen ? (
        <BookPicker
          groups={groups}
          currentSlug={currentSlug}
          currentName={currentName}
          onClose={close}
        />
      ) : null}
    </SwitcherContext.Provider>
  );
}

/** A button that opens the picker. Pass the current book's name (or null on Home). */
export function BookSwitcherTrigger({
  bookName,
  children,
  className,
  testId = "book-switcher-trigger",
}: {
  bookName: string | null;
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  const ctx = useContext(SwitcherContext);
  return (
    <button
      type="button"
      className={["book-switch-trigger", className].filter(Boolean).join(" ")}
      aria-label={bookSwitcherLabel(bookName)}
      aria-haspopup="dialog"
      aria-expanded={ctx?.isOpen ? true : false}
      data-testid={testId}
      onClick={(e) => ctx?.open(e.currentTarget)}
    >
      <span className="book-switch-text">{children}</span>
      <span className="book-switch-chevron" aria-hidden="true" />
    </button>
  );
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

function BookRow({
  book,
  current,
  onNavigate,
  onPick,
  testId,
}: {
  book: SwitcherBook;
  current: boolean;
  onNavigate: (slug: string) => void;
  /** Wide screens: choose the book, then show its chapters and verses in this dialog. */
  onPick?: (book: SwitcherBook) => void;
  testId: string;
}) {
  const href = switcherHref(book);
  if (!href) {
    return (
      <li>
        <span className="book-pick-item is-soon" data-testid={testId} data-built="false">
          <span className="book-pick-name">{book.name}</span>
          <span className="book-pick-tag" aria-hidden="true">
            Coming
          </span>
          <span className="sr-only">, coming soon, not available yet</span>
        </span>
      </li>
    );
  }
  return (
    <li>
      <Link
        href={href}
        className={`book-pick-item${current ? " is-current" : ""}`}
        aria-current={current ? "page" : undefined}
        data-testid={testId}
        data-built="true"
        onNavigate={(event) => {
          if (onPick && window.matchMedia("(min-width: 1200px)").matches) {
            event.preventDefault();
          }
        }}
        onClick={() => {
          onNavigate(book.slug);
          if (onPick && window.matchMedia("(min-width: 1200px)").matches) {
            onPick(book);
          }
        }}
      >
        <span className="book-pick-name">{book.name}</span>
        {current ? (
          <span className="book-pick-here" data-testid="book-pick-here">
            <span className="book-pick-here-mark" aria-hidden="true" />
            <span className="sr-only">, currently reading this book</span>
          </span>
        ) : null}
      </Link>
    </li>
  );
}

/** The sheet / dialog. Exported for tests; mounted by BookSwitcherProvider. */
export function BookPicker({
  groups,
  currentSlug,
  currentName,
  recentIds,
  initialTestament,
  onClose,
}: {
  groups: SwitcherGroup[];
  currentSlug: string | null;
  currentName: string | null;
  /** Test hook; the live sheet reads pba.recentBooks.v1 when it opens. */
  recentIds?: string[];
  initialTestament?: Testament;
  onClose: (restoreFocus: boolean) => void;
}) {
  const [testament, setTestament] = useState<Testament>(
    initialTestament ?? testamentOfSlug(groups, currentSlug) ?? "Old Testament",
  );
  const [recent, setRecent] = useState<string[]>(recentIds ?? []);
  const [picked, setPicked] = useState<SwitcherBook | null>(null);
  const [pickedChapter, setPickedChapter] = useState<number | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<string>>(() => new Set());
  const allGroupLabels = useMemo(() => groups.map((g) => g.label), [groups]);
  const allCollapsed = allGroupLabels.length > 0 && allGroupLabels.every((l) => collapsedGroups.has(l));
  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };
  const toggleAllGroups = () => {
    setCollapsedGroups(allCollapsed ? new Set() : new Set(allGroupLabels));
  };
  const pickedJump: JumpBook | undefined = picked
    ? jumpBooks(picked.built ? [picked.slug] : []).find((b) => b.slug === picked.slug)
    : undefined;
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const dragDelta = useRef(0);

  useEffect(() => {
    if (!recentIds) setRecent(readRecentBooks().map((r) => r.id));
  }, [recentIds]);

  // Focus the sheet on open, lock page scroll behind it, and undo both on close.
  useEffect(() => {
    const dialog = dialogRef.current;
    const current = dialog?.querySelector<HTMLElement>('[aria-current="page"]');
    const active = dialog?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    // On wide screens the tabs are hidden, so fall back to the current book, then the dialog itself.
    const target = [active, current].find((el) => el && el.offsetParent !== null) ?? dialog;
    target?.focus();
    document.body.classList.add("book-picker-open");
    return () => document.body.classList.remove("book-picker-open");
  }, []);

  // Recent is filtered by testament (Barry, Dec 19, 2026): each testament keeps its own three most
  // recent other built books, so John never shows under Old Testament and vice versa.
  const recentBooks = recentSwitcherBooks(groups, recent, currentSlug, Number.POSITIVE_INFINITY);
  const recentInTestament = (t: Testament) =>
    recentBooks.filter((b) => testamentOfSlug(groups, b.slug) === t).slice(0, 3);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose(true);
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = focusableIn(dialogRef.current);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const activeEl = document.activeElement;
    if (e.shiftKey && (activeEl === first || activeEl === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && activeEl === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next: Testament =
      e.key === "Home" || e.key === "ArrowLeft" ? SWITCHER_TESTAMENTS[0]! : SWITCHER_TESTAMENTS[1]!;
    setTestament(next);
    dialogRef.current?.querySelector<HTMLElement>(`#book-picker-tab-${next === "Old Testament" ? "ot" : "nt"}`)?.focus();
  };

  // Swipe down (from the grab handle, the heading, or the list when it is scrolled to the top) closes the sheet.
  const onTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const inBody = bodyRef.current?.contains(target) ?? false;
    if (inBody && (bodyRef.current?.scrollTop ?? 0) > 0) {
      dragStart.current = null;
      return;
    }
    dragStart.current = e.touches[0]?.clientY ?? null;
    dragDelta.current = 0;
  };
  const onTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (dragStart.current === null || !dialogRef.current) return;
    const dy = (e.touches[0]?.clientY ?? 0) - dragStart.current;
    dragDelta.current = dy;
    if (dy > 0) dialogRef.current.style.transform = `translateY(${dy}px)`;
  };
  const onTouchEnd = () => {
    if (dragStart.current === null || !dialogRef.current) return;
    const dy = dragDelta.current;
    dragStart.current = null;
    if (dy > SWIPE_CLOSE_PX) {
      onClose(true);
    } else {
      dialogRef.current.style.transform = "";
    }
  };

  // Choosing a book remembers where the reader was, then the book they chose (newest first).
  const navigate = (slug: string) => {
    if (currentSlug && currentSlug !== slug) recordRecentBook(currentSlug);
    recordRecentBook(slug);
  };

  return (
    <div className="book-picker-root" data-testid="book-picker-root">
      <div className="book-picker-backdrop" onClick={() => onClose(true)} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="book-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-picker-title"
        tabIndex={-1}
        data-testid="book-picker"
        data-testament={testament}
        onKeyDown={onKeyDown}
        onClickCapture={(event) => {
          if (!window.matchMedia("(min-width: 1200px)").matches) return;
          const link = (event.target as HTMLElement).closest("a.book-pick-item");
          if (!link) return;
          const id = link.getAttribute("data-testid") || "";
          const slug = id.replace(/^book-(pick|recent)-/, "");
          const book = groups.flatMap((g) => g.books).find((b) => b.slug === slug);
          if (!book || !book.built) return;
          event.preventDefault();
          event.stopPropagation();
          navigate(book.slug);
          setPicked(book);
          setPickedChapter(null);
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="book-picker-handle" aria-hidden="true" />
        <div className="book-picker-head">
          <h2 id="book-picker-title" className="book-picker-title">
            Books
            {currentName ? <span className="book-picker-here"> · now in {currentName}</span> : null}
          </h2>
          <div className="book-picker-head-actions">
            {/* Fast jump: typed reference, Book -> Chapter -> Verse taps, or keyword search. */}
            <VerseJumpTrigger className="verse-jump-switcher" label="Jump to a verse or search" />
            {!picked ? (
              <button
                type="button"
                className="book-picker-toggle-all"
                onClick={toggleAllGroups}
                data-testid="book-picker-toggle-all"
              >
                {allCollapsed ? "Expand all" : "Collapse all"}
              </button>
            ) : null}
            <button
              type="button"
              className="book-picker-close"
              onClick={() => onClose(true)}
              aria-label="Close book list"
              data-testid="book-picker-close"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>

        <div className="book-picker-tabs" role="tablist" aria-label="Testament" data-testid="book-picker-tabs">
          {SWITCHER_TESTAMENTS.map((t) => {
            const key = t === "Old Testament" ? "ot" : "nt";
            const selected = t === testament;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                id={`book-picker-tab-${key}`}
                aria-selected={selected}
                aria-controls={`book-picker-panel-${key}`}
                tabIndex={selected ? 0 : -1}
                className={`book-picker-tab${selected ? " is-active" : ""}`}
                data-testid={`book-picker-tab-${key}`}
                onClick={() => setTestament(t)}
                onKeyDown={onTabKey}
              >
                {t}
              </button>
            );
          })}
        </div>

        {picked && pickedJump ? (
          <div className="book-picker-chapters" data-testid="book-picker-chapters">
            <div className="book-picker-step-head">
              <button
                type="button"
                className="book-picker-back"
                onClick={() => {
                  if (pickedChapter != null) setPickedChapter(null);
                  else setPicked(null);
                }}
              >
                {pickedChapter != null ? "Chapters" : "All books"}
              </button>
              <h3 className="book-picker-step-title">
                {pickedChapter != null
                  ? `${picked.name} ${pickedJump.chapterVerses.length === 1 ? "" : pickedChapter}`.trim()
                  : picked.name}
              </h3>
              {pickedChapter != null ? (
                <button
                  type="button"
                  className="book-picker-open-chapter"
                  onClick={() => {
                    onClose(false);
                    window.location.assign(jumpHref(pickedJump, pickedChapter));
                  }}
                >
                  Open chapter
                </button>
              ) : (
                <button
                  type="button"
                  className="book-picker-open-chapter"
                  onClick={() => {
                    onClose(false);
                    window.location.assign(jumpHref(pickedJump, 1));
                  }}
                >
                  Open book
                </button>
              )}
            </div>
            {pickedChapter == null ? (
              <ul className="book-picker-number-grid" aria-label={`${picked.name} chapters`}>
                {pickedJump.chapterVerses.map((_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className="book-picker-number"
                      onClick={() => setPickedChapter(i + 1)}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="book-picker-number-grid" aria-label={`${picked.name} ${pickedChapter} verses`}>
                {Array.from({ length: pickedJump.chapterVerses[pickedChapter - 1] ?? 0 }, (_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className="book-picker-number"
                      onClick={() => {
                        onClose(false);
                        window.location.assign(jumpHref(pickedJump, pickedChapter, i + 1));
                      }}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
        <div className="book-picker-body" ref={bodyRef}>
          <div className="book-picker-columns">
            {SWITCHER_TESTAMENTS.map((t) => {
              const key = t === "Old Testament" ? "ot" : "nt";
              return (
                <div
                  key={t}
                  role="tabpanel"
                  id={`book-picker-panel-${key}`}
                  aria-labelledby={`book-picker-tab-${key}`}
                  className={`book-picker-panel${t === testament ? " is-active" : ""}`}
                  data-testid={`book-picker-panel-${key}`}
                >
                  <h3 className="book-picker-testament">{t}</h3>
                  {recentInTestament(t).length > 0 ? (
                    <section
                      className="book-picker-recent"
                      aria-labelledby={`book-picker-recent-h-${key}`}
                      data-testid={`book-picker-recent-${key}`}
                    >
                      <h4 id={`book-picker-recent-h-${key}`} className="book-picker-section">
                        Recent
                      </h4>
                      <ul className="book-pick-grid">
                        {recentInTestament(t).map((b) => (
                          <BookRow
                            key={b.slug}
                            book={b}
                            current={false}
                            onNavigate={navigate}
                            onPick={(book) => {
                              setPicked(book);
                              setPickedChapter(null);
                            }}
                            testId={`book-recent-${b.slug}`}
                          />
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {groupsForTestament(groups, t).map((group) => {
                    const isCollapsed = collapsedGroups.has(group.label);
                    const groupId = "book-picker-grp-" + group.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                    return (
                      <section key={group.label} aria-label={group.label} className="book-picker-group" data-collapsed={isCollapsed ? "true" : "false"}>
                        <h4 className="book-picker-section">
                          <button
                            type="button"
                            className="book-picker-section-toggle"
                            aria-expanded={!isCollapsed}
                            aria-controls={groupId}
                            onClick={() => toggleGroup(group.label)}
                            data-testid={groupId + "-toggle"}
                          >
                            <span className="book-picker-section-name">
                              {group.section}
                              <span className="book-picker-section-count"> ({group.books.length})</span>
                            </span>
                            <ExpandMark expanded={!isCollapsed} />
                          </button>
                        </h4>
                        <ul id={groupId} className="book-pick-grid" hidden={isCollapsed}>
                          {group.books.map((b) => (
                            <BookRow
                              key={b.slug}
                              book={b}
                              current={b.slug === currentSlug}
                              onNavigate={navigate}
                              onPick={(book) => {
                                setPicked(book);
                                setPickedChapter(null);
                              }}
                              testId={`book-pick-${b.slug}`}
                            />
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
