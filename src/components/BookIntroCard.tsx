import Link from "next/link";
import type { BookIntro } from "@/lib/content";

export function BookIntroCard({
  name,
  intro,
  hubHref,
}: {
  name: string;
  intro?: BookIntro;
  hubHref?: string;
}) {
  if (!intro) return null;
  return (
    <section className="card intro">
      <div className="intro-head">
        <span className="pill">{intro.testament}</span>
        <h3>{name}</h3>
      </div>
      <dl>
        <dt>✍️ Who wrote it</dt>
        <dd>{intro.author}</dd>
        <dt>📅 When</dt>
        <dd>{intro.written}</dd>
        <dt>🎯 Big idea</dt>
        <dd>{intro.focus}</dd>
      </dl>
      <h4>🧠 What we learn</h4>
      <ul>
        {intro.objectives.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
      {hubHref && (
        <p className="intro-hub-link">
          <Link href={hubHref} className="hub-link">
            {name}
          </Link>
        </p>
      )}
      <p className="fineprint">Book intro written by our team (not Scripture text).</p>
    </section>
  );
}
