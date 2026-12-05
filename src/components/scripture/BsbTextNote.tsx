import type { BsbTextNote as Note } from "@/lib/scripture/bsbGenesis";

/** The translation's own footnote (BSB), shown beside the passage. Verse text is never altered. */
export function BsbTextNotes({ notes }: { notes: Note[] }) {
  if (!notes.length) return null;
  return (
    <aside className="bsb-text-note" data-testid="bsb-text-note" aria-label="Translation note">
      {notes.map((note) => (
        <p key={note.text}>
          <strong>BSB note:</strong> {note.text}
        </p>
      ))}
    </aside>
  );
}
