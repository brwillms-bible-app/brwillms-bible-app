"use client";

import Link from "next/link";
import { bookSlugForSceneId } from "@/lib/activeBook";
import { reflectionPromptFor, reflectionSceneTitle, type SavedReflection } from "@/lib/reflections";
import { isHiddenSceneId } from "@/lib/hiddenScenes";

export function MyReflections({ items: saved }: { items: SavedReflection[] }) {
  // Reflections saved on a hidden duplicate scene are kept, but not listed (no album link to it).
  const items = saved.filter((item) => !isHiddenSceneId(item.sceneId));
  if (items.length === 0) return null;
  return (
    <section className="my-reflections" data-testid="my-reflections" aria-labelledby="my-reflections-heading">
      <h2 id="my-reflections-heading">My reflections</h2>
      <ul className="my-reflections-list">
        {items.map((item) => {
          const prompt = reflectionPromptFor(item.sceneId);
          const title = reflectionSceneTitle(item.sceneId, bookSlugForSceneId(item.sceneId) ?? "genesis");
          return (
            <li key={item.sceneId} className="my-reflections-item">
              <h3>
                <Link href={`/scene/${item.sceneId}`}>{title}</Link>
              </h3>
              {prompt ? <p className="saved-reflection-prompt">{prompt.prompt}</p> : null}
              {prompt?.passageRef ? <p className="fineprint">{prompt.passageRef}</p> : null}
              <p className="saved-reflection-text">{item.text}</p>
              <Link href={`/scene/${item.sceneId}`} className="text-btn">
                Open scene
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
