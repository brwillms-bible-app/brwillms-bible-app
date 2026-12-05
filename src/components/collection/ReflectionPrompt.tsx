"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LocalDataNotice } from "./LocalDataNotice";
import { focusableElements } from "@/lib/unlockReveal";
import { reflectionPromptFor, type SavedReflection } from "@/lib/reflections";
import { writeReflection } from "@/lib/reflectionStorage";
import { useAutoGrowTextarea } from "@/lib/autoGrowTextarea";

export function ReflectionPrompt({
  sceneId,
  initialText = "",
  onClose,
  onSaved,
}: {
  sceneId: string;
  initialText?: string;
  onClose: () => void;
  onSaved?: (saved: SavedReflection | null) => void;
}) {
  const prompt = reflectionPromptFor(sceneId);
  const titleId = useId();
  const promptId = useId();
  const areaId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [text, setText] = useState(initialText);
  const textRef = useAutoGrowTextarea(text);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    textRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const list = focusableElements(root);
      if (list.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !root.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previousFocus.current?.focus?.();
    };
  }, [onClose]);

  if (!prompt) return null;

  const canSave = text.trim().length > 0;

  const save = () => {
    if (!canSave) return;
    const saved = writeReflection(sceneId, text);
    onSaved?.(saved);
    onClose();
  };

  return (
    <div
      className={`reflection-prompt${reduced ? " is-reduced" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={promptId}
      data-testid="reflection-prompt"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="reflection-prompt-panel" ref={panelRef} tabIndex={-1}>
        <button
          type="button"
          className="reflection-prompt-close"
          onClick={onClose}
          aria-label="Close"
          data-testid="reflection-prompt-close"
        >
          <span aria-hidden="true">{"\u00d7"}</span>
        </button>
        <h2 id={titleId} className="reflection-prompt-heading">
          Take a moment
        </h2>
        <p id={promptId} className="reflection-prompt-question">
          {prompt.prompt}
        </p>
        <label className="reflection-prompt-label" htmlFor={areaId}>
          Your reflection (optional)
        </label>
        <textarea
          id={areaId}
          ref={textRef}
          className="reflection-prompt-input"
          rows={5}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="You can write a few words, or just sit with the story."
        />
        <LocalDataNotice />
        <div className="reflection-prompt-actions">
          <button type="button" className="hub-btn primary" onClick={save} disabled={!canSave} data-testid="reflection-save">
            Save
          </button>
          <button type="button" className="hub-btn secondary" onClick={onClose} data-testid="reflection-sit">
            Just sit with it
          </button>
        </div>
      </div>
    </div>
  );
}
