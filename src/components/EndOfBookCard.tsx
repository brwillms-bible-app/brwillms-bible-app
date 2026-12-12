import Link from "next/link";
import "@/app/end-of-book.css";
import type { EndOfBookCardData } from "@/lib/endOfBook";

/** "You finished [Book]" card shown at the end of a book's last scene or last chapter. */
export function EndOfBookCard({ data }: { data: EndOfBookCardData }) {
  const headingId = `end-of-book-title-${data.slug}`;
  return (
    <section className="card end-of-book-card" aria-labelledby={headingId} data-testid="end-of-book-card" data-book={data.slug}>
      <span className="end-of-book-rule" aria-hidden="true" />
      <h2 id={headingId} className="end-of-book-title">
        {data.title}
      </h2>
      <div className="end-of-book-actions">
        {data.nextBook ? (
          <Link href={data.nextBook.href} className="hub-btn primary" data-testid="end-of-book-next">
            {data.nextBook.label}
          </Link>
        ) : null}
        <Link
          href={data.quiz.href}
          className={`hub-btn ${data.nextBook ? "secondary" : "primary"}`}
          data-testid="end-of-book-quiz"
        >
          {data.quiz.label}
        </Link>
        <Link href={data.album.href} className="hub-btn secondary" data-testid="end-of-book-album">
          {data.album.label}
        </Link>
        <Link href={data.home.href} className="hub-btn secondary" data-testid="end-of-book-home">
          {data.home.label}
        </Link>
      </div>
    </section>
  );
}
