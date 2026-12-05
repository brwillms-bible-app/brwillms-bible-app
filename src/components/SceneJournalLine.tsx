"use client";

import { useEffect, useState } from "react";
import { readSceneJournal, writeSceneJournal } from "@/lib/sceneJournal";

export function SceneJournalLine({ sceneId }: { sceneId: string }) {
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setText(readSceneJournal(sceneId));
    setReady(true);
  }, [sceneId]);

  if (!sceneId) return null;

  return (
    <div id="scene-journal" className="scene-journal" data-testid="scene-journal">
      <label htmlFor={`scene-journal-${sceneId}`}>A line of your own, if you like</label>
      <textarea
        id={`scene-journal-${sceneId}`}
        rows={2}
        value={text}
        disabled={!ready}
        placeholder="One word or a sentence is enough. You can skip this."
        onChange={(e) => setText(e.target.value)}
        onBlur={() => writeSceneJournal(sceneId, text)}
      />
    </div>
  );
}
