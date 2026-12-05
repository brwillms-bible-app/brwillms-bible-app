"use client";

import { useEffect, useId, useState } from "react";
import { useAutoGrowTextarea } from "@/lib/autoGrowTextarea";
import {
  SHARE_TITLE,
  publicSceneUrl,
  reflectionCopyText,
  reflectionPromptFor,
  reflectionShareContent,
  type SavedReflection,
} from "@/lib/reflections";

async function copyToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* Fall through to the execCommand path. */
  }
  try {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "0";
    field.style.left = "-9999px";
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ReflectionShare({
  saved,
  defaultOpen = false,
}: {
  saved: SavedReflection;
  defaultOpen?: boolean;
}) {
  const prompt = reflectionPromptFor(saved.sceneId);
  const share = reflectionShareContent(saved, prompt);
  const areaId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState(share.text);
  const [status, setStatus] = useState("");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const draftRef = useAutoGrowTextarea(draft);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    setDraft(reflectionShareContent(saved, prompt).text);
  }, [saved, prompt]);

  const payload = {
    title: SHARE_TITLE,
    text: draft,
    url: publicSceneUrl(saved.sceneId),
  };

  const copyLink = async () => {
    const ok = await copyToClipboard(payload.url);
    setStatus(ok ? "Link copied. It goes to the scene only." : "Could not copy the link.");
  };

  const copyText = async () => {
    const ok = await copyToClipboard(reflectionCopyText(payload));
    setStatus(ok ? "Text copied, with a link to the scene." : "Could not copy the text.");
  };

  const shareNative = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        setStatus("Shared.");
        return;
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        if (name === "AbortError") {
          setStatus("");
          return;
        }
        /* Fall through to the copy-link fallback. */
      }
    }
    const ok = await copyToClipboard(payload.url);
    setStatus(
      ok
        ? "Sharing is not available here, so the scene link was copied instead."
        : "Sharing is not available, and the link could not be copied.",
    );
  };

  return (
    <div className="reflection-share-wrap">
      <button
        type="button"
        className="hub-btn secondary"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={areaId}
        data-testid="reflection-share-open"
      >
        Share with a friend
      </button>
      {open ? (
        <div
          className="reflection-share"
          id={areaId}
          data-testid="reflection-share"
          role="region"
          aria-labelledby={headingId}
        >
          <h3 id={headingId} className="reflection-share-heading">
            Share with a friend
          </h3>
          <label className="reflection-prompt-label" htmlFor={`${areaId}-note`}>
            A note you can edit
          </label>
          <textarea
            id={`${areaId}-note`}
            ref={draftRef}
            className="reflection-prompt-input"
            rows={8}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            data-testid="reflection-share-starter"
          />
          <p className="fineprint" data-testid="reflection-share-privacy">
            The link goes to the scene only. Your reflection stays in this note, not in the link.
          </p>
          <div className="reflection-prompt-actions">
            {canNativeShare ? (
              <button
                type="button"
                className="hub-btn primary"
                onClick={shareNative}
                data-testid="reflection-share-native"
              >
                Share
              </button>
            ) : null}
            <button
              type="button"
              className="hub-btn secondary"
              onClick={copyLink}
              data-testid="reflection-share-copy-link"
            >
              Copy link
            </button>
            <button
              type="button"
              className="hub-btn secondary"
              onClick={copyText}
              data-testid="reflection-share-copy-text"
            >
              Copy text
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {status}
          </p>
          {status ? (
            <p className="fineprint" data-testid="reflection-share-status">
              {status}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
