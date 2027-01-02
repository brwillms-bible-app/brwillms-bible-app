"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BookSwitcherTrigger } from "@/components/book/BookSwitcher";
import { VerseJumpTrigger } from "@/components/VerseJump";
import { ExpandMark } from "@/components/ExpandMark";
import { EmmausMark } from "@/components/EmmausMark";
import { useAppSettings } from "@/components/useAppSettings";
import { writeAppSettings } from "@/lib/appSettings";
import { OPEN_SETTINGS_EVENT } from "@/lib/settingsEvents";
import { isCompactRailPath, leftBarActiveId } from "@/lib/homeReaderState";

type IconName =
  | "home" | "books" | "search" | "plans" | "maps" | "timeline" | "quizzes" | "topics" | "album" | "progress" | "moon" | "sun" | "settings";

function Icon({ name }: { name: IconName }) {
  const common = { className: "wln-ic", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false };
  switch (name) {
    case "home": return <svg {...common}><path d="M3 11 12 3l9 8" /><path d="M5 10v10h14V10" /></svg>;
    case "books": return <svg {...common}><path d="M4 5.5A2 2 0 0 1 6 4h5v16H6a2 2 0 0 0-2 1.5z" /><path d="M20 5.5A2 2 0 0 0 18 4h-5v16h5a2 2 0 0 1 2 1.5z" /></svg>;
    case "search": return <svg {...common}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>;
    case "plans": return <svg {...common}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></svg>;
    case "maps": return <svg {...common}><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></svg>;
    case "timeline": return <svg {...common}><path d="M3 12h18" /><circle cx="7" cy="12" r="2" /><circle cx="13" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;
    case "quizzes": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" /><path d="M12 17h.01" /></svg>;
    case "topics": return <svg {...common}><path d="M5 4h14v16H5z" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>;
    case "album": return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="2" /><path d="m7 16 3.5-4 2.5 3 2-2.5L18 16" /></svg>;
    case "progress": return <svg {...common}><path d="M5 19V10m7 9V5m7 14v-6" /></svg>;
    case "moon": return <svg {...common}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>;
    case "sun": return <svg {...common}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
    case "settings": return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
  }
}

function RailBody({ active, compact, onNavigate, toggle }: { active: string | null; compact: boolean; onNavigate?: () => void; toggle?: ReactNode }) {
  const settings = useAppSettings();
  const link = (id: string, href: string, label: string, icon: IconName, extra?: ReactNode) => {
    const on = active === id;
    return (
      <Link
        href={href}
        className={"wln-item" + (on ? " is-active" : "")}
        aria-current={on ? "page" : undefined}
        data-tip={label}
        data-wln={id}
        onClick={onNavigate}
      >
        <Icon name={icon} />
        <span className="wln-lbl">{label}</span>
        {extra}
      </Link>
    );
  };
  return (
    <>
      <div className="wln-brand">
        <Link href="/" className="wln-brand-link" aria-label="Emmaus, Your Journey with God" onClick={onNavigate} data-tip="Emmaus">
          <EmmausMark kind={compact ? "rail" : "bar"} />
          {compact ? null : <span className="wln-brand-name">Emmaus</span>}
          <span className="wln-brand-sub">Your Journey with God</span>
        </Link>
      </div>
      <nav className="wln-groups" aria-label={compact ? "Primary, icons" : "Primary"}>
        <div className="wln-group">
          <p className="wln-group-label">Read</p>
          {link("home", "/", "Home", "home")}
          <BookSwitcherTrigger bookName={null} className={"wln-item wln-books" + (active === "books" ? " is-active" : "")} testId={compact ? "wln-books-compact" : "wln-books"}>
            <Icon name="books" />
            <span className="wln-lbl">Books</span>
            <span className="wln-badge" aria-hidden="true">66</span>
          </BookSwitcherTrigger>
          <VerseJumpTrigger className="wln-item wln-jump" label="Search & Jump" />
          {link("plans", "/plans", "Reading Plans", "plans")}
        </div>
        <div className="wln-sep" aria-hidden="true" />
        <div className="wln-group">
          <p className="wln-group-label">Explore</p>
          {link("maps", "/maps", "Maps", "maps")}
          {link("timeline", "/timeline", "Timeline", "timeline")}
          {link("quizzes", "/quizzes", "Quizzes", "quizzes")}
          {link("topics", "/topics", "Subject Guide", "topics")}
        </div>
        <div className="wln-sep" aria-hidden="true" />
        <div className="wln-group">
          <p className="wln-group-label">Yours</p>
          {link("album", "/collection", "My Album", "album")}
          {link("progress", "/progress", "Progress", "progress")}
        </div>
        <div className="wln-spacer" aria-hidden="true" />
        <div className="wln-sep" aria-hidden="true" />
        <div className="wln-group">
          <button
            type="button"
            className="wln-item wln-night"
            aria-pressed={settings.nightMode}
            data-tip={settings.nightMode ? "Day Mode" : "Night Mode"}
            data-wln="night"
            onClick={() => writeAppSettings({ nightMode: !settings.nightMode })}
          >
            <Icon name={settings.nightMode ? "sun" : "moon"} />
            <span className="wln-lbl">{settings.nightMode ? "Day Mode" : "Night Mode"}</span>
          </button>
          <button
            type="button"
            className="wln-item wln-settings"
            data-tip="Settings"
            data-wln="settings"
            aria-haspopup="dialog"
            onClick={() => {
              onNavigate?.();
              window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
            }}
          >
            <Icon name="settings" />
            <span className="wln-lbl">Settings</span>
          </button>
        </div>
      </nav>
      {toggle}
    </>
  );
}

/**
 * Wide-screen (>= 1200px) left navigation bar (Barry approved, Dec 29, 2026).
 * Hidden below 1200px, where the original top bar stays. On book hubs and chapter readers it
 * collapses to a 56px icon rail; the plus circle opens the full labeled bar as an overlay.
 */
export function WideLeftBar() {
  const pathname = usePathname();
  const compact = isCompactRailPath(pathname);
  const active = leftBarActiveId(pathname);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-wln", compact ? "compact" : "full");
    return () => root.removeAttribute("data-wln");
  }, [compact]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Books and Search & Jump reuse the existing triggers; give their compact icons a text tooltip.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".wide-left-nav .wln-books, .wln-overlay .wln-books").forEach((el) => el.setAttribute("data-tip", "Books"));
    document.querySelectorAll<HTMLElement>(".wide-left-nav .wln-jump, .wln-overlay .wln-jump").forEach((el) => el.setAttribute("data-tip", "Search & Jump"));
  }, [compact, open]);

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => toggleRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    const panel = overlayRef.current;
    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')) : [];
    window.setTimeout(() => focusables()[0]?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const toggle = compact ? (
    <button
      ref={toggleRef}
      type="button"
      className="wln-toggle"
      aria-expanded={open}
      aria-controls="wln-overlay"
      aria-label={open ? "Close navigation" : "Expand navigation"}
      data-testid="wln-toggle"
      onClick={() => (open ? close() : setOpen(true))}
    >
      <ExpandMark expanded={open} />
    </button>
  ) : null;

  return (
    <>
      <aside className={"wide-left-nav" + (compact ? " is-compact" : "")} data-testid="wide-left-nav" data-compact={compact ? "true" : "false"}>
        <RailBody active={active} compact={compact} toggle={toggle} />
      </aside>
      {compact && open ? (
        <div className="wln-overlay-root" data-testid="wln-overlay-root">
          <div className="wln-scrim" data-testid="wln-scrim" onClick={close} aria-hidden="true" />
          <div
            ref={overlayRef}
            id="wln-overlay"
            className="wln-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            data-testid="wln-overlay"
          >
            <RailBody
              active={active}
              compact={false}
              onNavigate={() => setOpen(false)}
              toggle={
                <button type="button" className="wln-toggle" aria-expanded="true" aria-label="Close navigation" data-testid="wln-overlay-close" onClick={close}>
                  <ExpandMark expanded />
                </button>
              }
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
