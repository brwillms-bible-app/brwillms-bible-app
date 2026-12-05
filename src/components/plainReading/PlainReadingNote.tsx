export function PlainReadingNote({ note }: { note: string }) {
  return (
    <p className="plain-reading-note" data-testid="plain-reading-note">
      {note}
    </p>
  );
}
