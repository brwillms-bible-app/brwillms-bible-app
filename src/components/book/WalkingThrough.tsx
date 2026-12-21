"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { walkingThroughTitle } from "@/lib/walkingThrough";
import { BookSwitcherProvider, BookSwitcherTrigger } from "@/components/book/BookSwitcher";
import type { SwitcherGroup } from "@/lib/bookSwitcherHelpers";

const WalkingThroughContext = createContext<{
  bookName: string | null;
  setBookName: (name: string | null) => void;
} | null>(null);

export function WalkingThroughProvider({ children }: { children: ReactNode }) {
  const [bookName, setBookName] = useState<string | null>(null);
  const value = useMemo(() => ({ bookName, setBookName }), [bookName]);
  return <WalkingThroughContext.Provider value={value}>{children}</WalkingThroughContext.Provider>;
}

/** The book the page is about (set by SetWalkingThrough), or null on Home and other non-book pages. */
export function useWalkingThroughBook(): string | null {
  return useContext(WalkingThroughContext)?.bookName ?? null;
}

/** Mounts the book switcher once for the whole app, knowing which book the page is about. */
export function BookSwitcherHost({ groups, children }: { groups: SwitcherGroup[]; children: ReactNode }) {
  const bookName = useContext(WalkingThroughContext)?.bookName ?? null;
  return (
    <BookSwitcherProvider groups={groups} currentName={bookName}>
      {children}
    </BookSwitcherProvider>
  );
}

/** Call from book hub and chapter pages so the header can show the book line. */
export function SetWalkingThrough({ bookName }: { bookName: string }) {
  const ctx = useContext(WalkingThroughContext);
  const setBookName = ctx?.setBookName;
  useLayoutEffect(() => {
    if (!setBookName) return;
    setBookName(bookName);
    return () => setBookName(null);
  }, [bookName, setBookName]);
  return null;
}

/**
 * Small line directly under the Emmaus tagline in the site header. It is also the book switcher:
 * a button with a small chevron that opens the book picker. On Home, where there is no book line,
 * the same slot holds a quiet "Books" button.
 */
export function HeaderWalkingThrough() {
  const bookName = useContext(WalkingThroughContext)?.bookName;
  if (!bookName) {
    return (
      <p className="logo-walking logo-books" data-testid="walking-through-books">
        <BookSwitcherTrigger bookName={null} className="book-switch-header" testId="book-switcher-home">
          Books
        </BookSwitcherTrigger>
      </p>
    );
  }
  return (
    <p className="logo-walking" data-testid="walking-through">
      <BookSwitcherTrigger bookName={bookName} className="book-switch-header" testId="book-switcher-header">
        <span className="walking-label-prod">Walking through the book of {bookName}</span>
        <span className="walking-label-wide">{walkingThroughTitle(bookName)}</span>
      </BookSwitcherTrigger>
    </p>
  );
}
