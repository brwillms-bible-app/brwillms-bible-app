import Link from "next/link";
import { readChapterLinkForScene, timelineLinkForBook } from "@/lib/readingEscapeLinks";

/**
 * Scene page header: "Read <Book> <chapter>" (the chapter reader at this scene's first verse) and a
 * separate small "Timeline" link. Hidden while the guided Meet Jesus rail is active.
 */
export function SceneEscapeLinks({ sceneId, bookSlug, hidden = false }: { sceneId: string; bookSlug: string; hidden?: boolean }) {
  if (hidden) return null;
  const read = readChapterLinkForScene(sceneId);
  const timeline = timelineLinkForBook(bookSlug);
  if (!read && !timeline) return null;
  return (
    <nav className="escape-links escape-links-scene" aria-label="Read this passage another way" data-testid="scene-escape-links">
      {read ? (
        <Link href={read.href} className="escape-link escape-link-read" data-testid="scene-read-chapter">
          <svg className="escape-link-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM7 11v2h10v-2H7zm0 4v2h10v-2H7z" />
          </svg>
          <span>{read.label}</span>
        </Link>
      ) : null}
      {timeline ? (
        <Link href={timeline.href} className="escape-link escape-link-timeline" data-testid="scene-timeline-link">
          <TimelineIcon />
          <span>{timeline.label}</span>
        </Link>
      ) : null}
    </nav>
  );
}

/** Chapter page header: one small "Timeline" link beside the existing "View the scene" chip (never a second scene control). */
export function ChapterTimelineLink({ bookSlug, hidden = false }: { bookSlug: string; hidden?: boolean }) {
  if (hidden) return null;
  const timeline = timelineLinkForBook(bookSlug);
  if (!timeline) return null;
  return (
    <Link
      href={timeline.href}
      className="escape-link escape-link-timeline chapter-timeline-link"
      data-testid="chapter-timeline-link"
      aria-label="Timeline for this book"
    >
      <TimelineIcon />
      <span>{timeline.label}</span>
    </Link>
  );
}

function TimelineIcon() {
  return (
    <svg className="escape-link-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M11 2h2v3h-2V2zm0 17h2v3h-2v-3zM4 11h16v2H4v-2zm-1 1a2 2 0 1 1 4 0 2 2 0 0 1-4 0zm7 0a2 2 0 1 1 4 0 2 2 0 0 1-4 0zm7 0a2 2 0 1 1 4 0 2 2 0 0 1-4 0z" />
    </svg>
  );
}
