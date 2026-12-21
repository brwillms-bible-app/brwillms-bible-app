/** Visible line under the Emmaus title, built from the book's display name only. */
export function walkingThroughTitle(bookName: string): string {
  const name = bookName.trim();
  if (name === "Psalms") return "Walking through Psalms";
  if (name === "Song of Solomon") return "Walking through the Song of Solomon";
  return `Walking through the book of ${name}`;
}
