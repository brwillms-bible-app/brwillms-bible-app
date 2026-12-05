import type { BsbVerse } from "@/lib/scripture/bsbGenesis";

export function ScriptureText({
  reference,
  verses,
  heading,
}: {
  reference: string;
  verses: BsbVerse[];
  heading?: string;
}) {
  return (
    <section className="scripture-text" data-testid="scripture-text" aria-label={reference}>
      {heading ? <h2 className="scripture-heading">{heading}</h2> : null}
      <p className="scripture-ref">{reference}</p>
      <ol className="scripture-verses">
        {verses.map((verse) => (
          <li key={verse.verse} id={`v${verse.verse}`} value={verse.verse}>
            <sup className="scripture-verse-num">{verse.verse}</sup>
            <span>{verse.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function BsbPublicDomainNote() {
  return (
    <p className="scripture-bsb-note" data-testid="bsb-public-domain-note">
      Berean Standard Bible (BSB), public domain
    </p>
  );
}
