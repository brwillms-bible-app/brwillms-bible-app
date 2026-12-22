"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readMeetJesusPlaylistState } from "@/lib/meetJesusStarted";
import { readLastScene } from "@/lib/continueProgress";
import { readCollectionProgress } from "@/lib/collectionProgressStore";
import { readListening } from "@/lib/listeningProgress";
import { genesisRow, johnRow, showWhatsNext, type NextRow } from "@/lib/afterMeetJesus";

interface View {
  show: boolean;
  genesis: NextRow;
  john: NextRow;
}

function readView(planActive: boolean): View {
  const fallback: View = {
    show: false,
    genesis: { label: "Start reading Genesis", href: "/book/genesis/1?from=home#v1" },
    john: { label: "Read John from the beginning", href: "/book/john/1?from=home#v1" },
  };
  if (typeof window === "undefined") return fallback;
  try {
    const input = {
      allDone: readMeetJesusPlaylistState().allDone,
      planActive,
      lastScene: readLastScene(),
      collection: readCollectionProgress(),
      listening: readListening(),
    };
    return { show: showWhatsNext(input), genesis: genesisRow(input), john: johnRow(input) };
  } catch {
    return fallback;
  }
}

/** Whether Home should show the What's next card in the Continue spot. */
export function useWhatsNext(planActive: boolean): View {
  const [view, setView] = useState<View>(() => readView(false));
  useEffect(() => {
    const sync = () => setView(readView(planActive));
    sync();
    const events = ["storage", "pageshow", "focus", "pba:last-scene", "pba:collection-progress", "pba:listening", "pba:meet-jesus"];
    events.forEach((n) => window.addEventListener(n, sync));
    return () => events.forEach((n) => window.removeEventListener(n, sync));
  }, [planActive]);
  return view;
}

function seeAllBooks(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById("books-at-a-glance");
  if (!target) return;
  event.preventDefault();
  const toggle = document.querySelector<HTMLButtonElement>('[data-testid="ot-books-toggle"]');
  if (toggle && toggle.getAttribute("aria-expanded") !== "true") toggle.click();
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * One small card after the Meet Jesus playlist is finished (council review, Barry approved for preview 10:33 PM).
 * Takes the Continue spot. Rows open the words with ?from=home and never start audio by themselves.
 */
export function WhatsNextCard({ view }: { view: View }) {
  return (
    <section className="home-resume whats-next" data-testid="whats-next-card" aria-labelledby="whats-next-title">
      <h2 id="whats-next-title" className="whats-next-title">
        You finished Meet Jesus. Where would you like to go next?
      </h2>
      <Link href={view.genesis.href} className="hub-btn primary whats-next-row" data-testid="whats-next-genesis">
        {view.genesis.label}
      </Link>
      <Link href={view.john.href} className="hub-btn whats-next-row" data-testid="whats-next-john">
        {view.john.label}
      </Link>
      <a href="#books-at-a-glance" className="whats-next-link" onClick={seeAllBooks} data-testid="whats-next-books">
        See all the books
      </a>
    </section>
  );
}
