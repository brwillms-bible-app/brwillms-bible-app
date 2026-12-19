import Link from "next/link";
import { homeBookLinkHref } from "@/lib/homeBookLink";

/** Book name in the Home "at a glance" lists: opens the book hub (or the plain reader for a book without a hub). */
export function HomeBookNameLink({ slug, name, testId }: { slug: string; name: string; testId: string }) {
  const href = homeBookLinkHref(slug);
  if (!href) return <>{name}</>;
  return (
    <Link href={href} className="ot-book-focus" data-testid={testId}>
      {name}
    </Link>
  );
}
