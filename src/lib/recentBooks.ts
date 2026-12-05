/** Recently viewed books on the home page. Book ids and timestamps only — never verse text. */
export const RECENT_BOOKS_STORAGE_KEY = "pba.recentBooks.v1";
export const RECENT_BOOKS_EVENT = "pba:recent-books";
export const FOCUS_BOOK_EVENT = "pba:focus-book";

export const RECENT_BOOKS_LIMIT = 10;
export const RECENT_BOOKS_VISIBLE = 3;

export interface RecentBook {
  id: string;
  at: number;
}

export interface FocusBookDetail {
  id: string;
}

export function parseRecentBooks(raw: unknown): RecentBook[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const items: RecentBook[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const id = (entry as { id?: unknown }).id;
    const at = (entry as { at?: unknown }).at;
    if (typeof id !== "string" || !id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    const when = typeof at === "number" && Number.isFinite(at) ? at : 0;
    items.push({ id, at: when });
  }
  return items.sort((a, b) => b.at - a.at).slice(0, RECENT_BOOKS_LIMIT);
}

export function readRecentBooks(): RecentBook[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_BOOKS_STORAGE_KEY);
    if (!raw) return [];
    return parseRecentBooks(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeRecentBooks(items: RecentBook[]): RecentBook[] {
  const next = parseRecentBooks(items);
  if (typeof window === "undefined") return next;
  try {
    window.localStorage.setItem(RECENT_BOOKS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENT_BOOKS_EVENT));
  } catch {
    /* Private mode or a full store should not break the page. */
  }
  return next;
}

export function recordRecentBook(id: string, at: number = Date.now()): RecentBook[] {
  if (!id) return readRecentBooks();
  const rest = readRecentBooks().filter((item) => item.id !== id);
  return writeRecentBooks([{ id, at }, ...rest]);
}

export function clearRecentBooks(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_BOOKS_STORAGE_KEY);
    window.dispatchEvent(new Event(RECENT_BOOKS_EVENT));
  } catch {
    /* Private mode or a full store should not break the page. */
  }
}

/** Record a view and ask the home story focus to switch to this book. */
export function focusBook(id: string): void {
  if (!id || typeof window === "undefined") return;
  recordRecentBook(id);
  window.dispatchEvent(new CustomEvent<FocusBookDetail>(FOCUS_BOOK_EVENT, { detail: { id } }));
}

/** Previous books to show on home, excluding the one already in focus. Most recent first, up to 3. */
export function previousRecentBooks(
  recent: readonly RecentBook[],
  currentId: string | null | undefined,
  limit: number = RECENT_BOOKS_VISIBLE,
): RecentBook[] {
  return recent.filter((item) => item.id !== currentId).slice(0, limit);
}
