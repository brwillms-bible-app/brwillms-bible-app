"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BookSceneEntry, DiscussionPrompt } from "@/lib/books";

/** Empty-state copy is pending Barry's approval. Swap only this helper. */
export function discussionPromptsEmptyMessage(bookName: string): string {
  return `Discussion prompts for ${bookName} are coming soon.`;
}

function DiscussionPromptsEmpty({
  objectives,
  bookName,
  embedded = false,
}: {
  objectives: string[];
  bookName: string;
  embedded?: boolean;
}) {
  const hasObjectives = objectives.length > 0;
  return (
    <section
      id={embedded ? undefined : "hub-discuss"}
      className="hub-section hub-discuss discuss-empty"
      aria-labelledby={hasObjectives ? "hub-discuss-heading" : undefined}
      aria-label={hasObjectives ? undefined : `Go Deeper for ${bookName}`}
      data-testid="discuss-empty"
    >
      {hasObjectives ? (
        <div className="discuss-objectives">
          <h3 id="hub-discuss-heading">What we learn in {bookName}</h3>
          <ul>
            {objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="muted">{discussionPromptsEmptyMessage(bookName)}</p>
    </section>
  );
}

export function DiscussionPrompts({
  prompts,
  scenes,
  objectives,
  bookName = "Genesis",
  embedded = false,
}: {
  prompts: DiscussionPrompt[];
  scenes: BookSceneEntry[];
  objectives: string[];
  bookName?: string;
  embedded?: boolean;
}) {
  if (prompts.length === 0) {
    return <DiscussionPromptsEmpty objectives={objectives} bookName={bookName} embedded={embedded} />;
  }

  return (
    <DiscussionPromptsList
      prompts={prompts}
      scenes={scenes}
      objectives={objectives}
      bookName={bookName}
      embedded={embedded}
    />
  );
}

function DiscussionPromptsList({
  prompts,
  scenes,
  objectives,
  bookName,
  embedded,
}: {
  prompts: DiscussionPrompt[];
  scenes: BookSceneEntry[];
  objectives: string[];
  bookName: string;
  embedded: boolean;
}) {
  const [open, setOpen] = useState(!embedded);
  useEffect(() => {
    if (embedded) {
      setOpen(true);
      return;
    }
    const mq = window.matchMedia("(max-width: 860px)");
    const sync = () => setOpen(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [embedded]);

  const sceneById = new Map(scenes.map((s) => [s.id, s]));
  const bookLevel = prompts.filter((p) => p.scope === "book" || !p.sceneId);
  const perScene = prompts.filter((p) => p.sceneId);

  return (
    <section id={embedded ? undefined : "hub-discuss"} className="hub-section hub-discuss" aria-labelledby="hub-discuss-heading">
      <div className="discuss-head">
        <h2 id="hub-discuss-heading">Go Deeper</h2>
        {!embedded && (
          <button
            type="button"
            className="discuss-toggle"
            aria-expanded={open}
            aria-controls="hub-discuss-body"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Hide prompts" : "Show prompts"}
          </button>
        )}
      </div>
      {open && (
        <div id="hub-discuss-body">
          <p className="muted">
            These short prompts are for talking about the story. They are not a quiz.
          </p>
          {objectives.length > 0 && (
            <div className="discuss-objectives">
              <h3>What we learn in {bookName}</h3>
              <ul>
                {objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          )}
          {bookLevel.map((p) => (
            <blockquote key={p.id} className="discuss-prompt">
              <p>{p.prompt}</p>
              <footer>Book-level prompt</footer>
            </blockquote>
          ))}
          {perScene.map((p) => {
            const scene = p.sceneId ? sceneById.get(p.sceneId) : undefined;
            return (
              <blockquote key={p.id} className="discuss-prompt">
                <p>{p.prompt}</p>
                <footer>
                  {scene ? (
                    scene.status === "built" ? (
                      <>
                        <Link href={`/scene/${scene.id}`}>{scene.title}</Link>
                        {" · "}
                        {scene.reference}
                      </>
                    ) : (
                      <>
                        {scene.title} ({scene.reference}) · coming soon
                      </>
                    )
                  ) : null}
                </footer>
              </blockquote>
            );
          })}
        </div>
      )}
    </section>
  );
}
