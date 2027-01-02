"use client";

import { ExpandMark } from "@/components/ExpandMark";

import "@/app/bible-progress.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  bookStatus,
  chaptersLabel,
  percentLabel,
  type BookProgress,
  type ProgressStructure,
  type SectionProgress,
  type TestamentProgress,
} from "@/lib/bibleProgress";
import { BibleProgressMeter } from "./BibleProgressMeter";
import { useBibleProgress } from "./useBibleProgress";

function BookRow({ item }: { item: BookProgress }) {
  const status = bookStatus(item);
  const body = (
    <>
      <span className="bp-book-name">{item.book.name}</span>
      {status === "coming-soon" ? (
        <span className="bp-badge" data-testid={"bp-soon-" + item.book.slug}>
          Coming soon
        </span>
      ) : (
        <span className="bp-book-count">
          {status === "finished" ? "Finished" : chaptersLabel(item.read, item.total)}
        </span>
      )}
      <BibleProgressMeter tally={item} label={item.book.name} size="sm" />
    </>
  );
  return (
    <li className={"bp-book is-" + status} data-testid={"bp-book-" + item.book.slug} data-status={status}>
      {item.book.available ? (
        <Link href={"/book/" + item.book.slug} className="bp-book-row bp-book-link">
          {body}
        </Link>
      ) : (
        <div className="bp-book-row" aria-label={item.book.name + ", coming soon"}>
          {body}
        </div>
      )}
    </li>
  );
}

function SectionCard({
  section,
  open,
  onToggle,
}: {
  section: SectionProgress;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = "bp-books-" + section.key;
  const allSoon = section.openBooks === 0;
  return (
    <li className="bp-section" data-testid={"bp-section-" + section.key} data-open={open ? "true" : "false"}>
      <button
        type="button"
        className="bp-section-head"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        data-testid={"bp-toggle-" + section.key}
      >
        <span className="bp-section-title">{section.title}</span>
        <span className="bp-section-figure">
          {chaptersLabel(section.read, section.total)} <span className="bp-unit">chapters</span>
        </span>
        <BibleProgressMeter tally={section} label={section.testament + ", " + section.title} />
        <span className="bp-section-meta">
          {section.books} {section.books === 1 ? "book" : "books"}
          {allSoon ? " · all coming soon" : section.openBooks === section.books ? " · all open" : " · " + section.openBooks + " open"}
        </span>
        <ExpandMark expanded={open} />
      </button>
      <ul id={panelId} className="bp-books" hidden={!open}>
        {section.items.map((item) => (
          <BookRow key={item.book.number} item={item} />
        ))}
      </ul>
    </li>
  );
}

function TestamentBlock({
  testament,
  openKeys,
  toggle,
}: {
  testament: TestamentProgress;
  openKeys: ReadonlySet<string>;
  toggle: (key: string) => void;
}) {
  const id = testament.testament === "Old Testament" ? "ot" : "nt";
  return (
    <section className="bp-testament" aria-labelledby={"bp-" + id + "-title"} data-testid={"bp-testament-" + id}>
      <div className="bp-testament-head">
        <h2 id={"bp-" + id + "-title"}>{testament.testament}</h2>
        <p className="bp-testament-figure">
          <strong>{chaptersLabel(testament.read, testament.total)}</strong> chapters · {percentLabel(testament.read, testament.total)}
        </p>
      </div>
      <BibleProgressMeter tally={testament} label={testament.testament} size="md" />
      <p className="bp-testament-meta">
        {testament.books} books · {testament.openBooks} open to read now
      </p>
      <ul className="bp-sections">
        {testament.sections.map((section) => (
          <SectionCard key={section.key} section={section} open={openKeys.has(section.key)} onToggle={() => toggle(section.key)} />
        ))}
      </ul>
    </section>
  );
}

/** The full page: whole Bible, each testament, each section, and every one of the 66 books. */
export function BibleProgressView({ structure }: { structure: ProgressStructure }) {
  const progress = useBibleProgress(structure);
  // Every section starts closed, so the page stays compact on every screen.
  const [chosenKeys, setChosenKeys] = useState<ReadonlySet<string> | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  // Very tall wide screens have room for every book, so start with all sections open there
  // (until the reader chooses) instead of leaving the lower half of the panels empty.
  const [tallRoom, setTallRoom] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1800px) and (min-height: 1100px)");
    const update = () => setTallRoom(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  if (!progress) {
    return (
      <p className="muted" data-testid="bible-progress-loading">
        Loading your progress…
      </p>
    );
  }
  const allKeys = progress.testaments.flatMap((t) => t.sections.map((s) => s.key));
  const openKeys: ReadonlySet<string> = chosenKeys ?? (tallRoom ? new Set(allKeys) : new Set<string>());
  const setOpenKeys = setChosenKeys;
  const allOpen = allKeys.every((k) => openKeys.has(k));
  const toggle = (key: string) =>
    setOpenKeys((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const { overall } = progress;
  const soonBooks = overall.books - overall.openBooks;
  return (
    <div className="bp-page" data-testid="bible-progress" data-read={overall.read} data-total={overall.total}>
      <section className="bp-hero" aria-labelledby="bp-hero-title" data-testid="bp-overall">
        <div className="bp-hero-titlerow">
          <h2 id="bp-hero-title" className="bp-hero-title">
            The whole Bible
          </h2>
          <button
            type="button"
            className="bp-info-toggle"
            aria-expanded={infoOpen}
            aria-controls="bp-how-panel"
            aria-label={infoOpen ? "Hide how progress is counted" : "How progress is counted"}
            data-testid="bp-info-toggle"
            onClick={() => setInfoOpen((v) => !v)}
          >
            <ExpandMark expanded={infoOpen} />
          </button>
        </div>
        <p className="bp-hero-figure">
          <strong className="bp-big">{overall.read.toLocaleString("en-US")}</strong>
          <span className="bp-of"> of {overall.total.toLocaleString("en-US")} chapters read</span>
          <span className="bp-pct">{percentLabel(overall.read, overall.total)}</span>
        </p>
        <BibleProgressMeter tally={overall} label="Whole Bible" size="lg" testId="bp-overall-meter" />
        <ul className="bp-legend" aria-label="How to read the bar">
          <li>
            <span className="bp-swatch bp-swatch-read" aria-hidden="true" /> Read
          </li>
          <li>
            <span className="bp-swatch bp-swatch-open" aria-hidden="true" /> Open to read now ({overall.open.toLocaleString("en-US")} chapters, {overall.openBooks} books)
          </li>
          <li>
            <span className="bp-swatch bp-swatch-soon" aria-hidden="true" /> Coming soon ({(overall.total - overall.open).toLocaleString("en-US")} chapters, {soonBooks} books)
          </li>
        </ul>
        <div id="bp-how-panel" className="bp-how-panel" hidden={!infoOpen} data-testid="bp-how-panel">
        <p className="bp-how">
          A chapter counts once you have finished it in the reader, or once the scenes you have finished cover all of it.
          This stays on this device. Books not yet in the app are listed so you can see the whole Bible, and count toward the total.
        </p>
        </div>
      </section>

      <div className="bp-toolbar">
        <Link href="/settings/backup" className="bp-backup-link" data-testid="progress-backup-link">
          Backup &amp; move to another device <span aria-hidden="true">→</span>
        </Link>
        <button
          type="button"
          className="bp-expand"
          onClick={() => setOpenKeys(allOpen ? new Set() : new Set(allKeys))}
          data-testid="bp-expand-all"
        >
          {allOpen ? "Hide all books" : "Show all books"}
        </button>
      </div>

      <div className="bp-testaments">
        {progress.testaments.map((t) => (
          <TestamentBlock key={t.testament} testament={t} openKeys={openKeys} toggle={toggle} />
        ))}
      </div>
    </div>
  );
}
