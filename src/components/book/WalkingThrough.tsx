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

const WalkingThroughContext = createContext<{
  bookName: string | null;
  setBookName: (name: string | null) => void;
} | null>(null);

export function WalkingThroughProvider({ children }: { children: ReactNode }) {
  const [bookName, setBookName] = useState<string | null>(null);
  const value = useMemo(() => ({ bookName, setBookName }), [bookName]);
  return <WalkingThroughContext.Provider value={value}>{children}</WalkingThroughContext.Provider>;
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

/** Small line directly under the Emmaus tagline in the site header. */
export function HeaderWalkingThrough() {
  const bookName = useContext(WalkingThroughContext)?.bookName;
  if (!bookName) return null;
  return (
    <p className="logo-walking" data-testid="walking-through">
      {walkingThroughTitle(bookName)}
    </p>
  );
}
