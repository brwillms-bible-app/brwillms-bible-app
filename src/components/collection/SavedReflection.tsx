"use client";

import { useId, useState } from "react";
import { useAutoGrowTextarea } from "@/lib/autoGrowTextarea";
import { LocalDataNotice } from "./LocalDataNotice";
import { ReflectionShare } from "./ReflectionShare";
import { reflectionPromptFor, type SavedReflection as SavedReflectionData } from "@/lib/reflections";
import { clearReflection, writeReflection } from "@/lib/reflectionStorage";

export function SavedReflection({
  sceneId,
  saved,
  onChange,
  allowEmptyPrompt = true,
  defaultShareOpen = false,
}: {
  sceneId: string;
  saved: SavedReflectionData | null;
  onChange: (saved: SavedReflectionData | null) => void;
  /** When true, show a button to write a first reflection if none is saved. */
  allowEmptyPrompt?: boolean;
  /** Open the share-with-a-friend panel, used by ?demo=share. */
  defaultShareOpen?: boolean;
}) {
  const prompt = reflectionPromptFor(sceneId);
  const areaId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(saved?.text ?? "");
  const [status, setStatus] = useState("");
  const draftRef = useAutoGrowTextarea(draft);

  if (!prompt) return null;
  if (!saved && !allowEmptyPrompt) return null;

  const startEdit = () => {
    setDraft(saved?.text ?? "");
    setEditing(true);
    setStatus("");
  };

  const save = () => {
    const next = writeReflection(sceneId, draft);
    onChange(next);
    setEditing(false);
    setStatus(next ? "Reflection saved." : "Reflection cleared.");
  };

  const remove = () => {
    clearReflection(sceneId);
    onChange(null);
    setEditing(false);
    setDraft("");
    setStatus("Reflection deleted.");
  };

  return (
    <section className="saved-reflection" data-testid="saved-reflection" aria-labelledby={`${areaId}-heading`}>
      <h2 id={`${areaId}-heading`}>Your reflection</h2>
      <p className="saved-reflection-prompt">{prompt.prompt}</p>
      {editing || !saved ? (
        <>
          <label className="reflection-prompt-label" htmlFor={areaId}>
            {saved ? "Edit your reflection" : "Write a reflection (optional)"}
          </label>
          <textarea
            id={areaId}
            ref={draftRef}
            className="reflection-prompt-input"
            rows={5}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <LocalDataNotice />
          <div className="reflection-prompt-actions">
            <button
              type="button"
              className="hub-btn primary"
              onClick={save}
              disabled={!draft.trim()}
              data-testid="reflection-save-edit"
            >
              Save
            </button>
            {saved ? (
              <button type="button" className="hub-btn secondary" onClick={() => setEditing(false)}>
                Cancel
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <p className="saved-reflection-text" data-testid="saved-reflection-text">
            {saved.text}
          </p>
          <LocalDataNotice />
          <div className="reflection-prompt-actions">
            <button type="button" className="hub-btn secondary" onClick={startEdit} data-testid="reflection-edit">
              Edit
            </button>
            <button type="button" className="hub-btn secondary" onClick={remove} data-testid="reflection-delete">
              Delete
            </button>
            <ReflectionShare saved={saved} defaultOpen={defaultShareOpen} />
          </div>
        </>
      )}
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
