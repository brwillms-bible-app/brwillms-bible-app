"use client";

import { useEffect, useState } from "react";

/** Quiet "Saved for offline" mark on a book hub, shown only when that book is saved. */
export function SavedOfflineMark({ slug }: { slug: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let alive = true;
    const check = () => {
      const sw = navigator.serviceWorker.controller;
      if (!sw) return;
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => {
        const b = e.data?.books?.[slug];
        if (alive) setSaved(!!b && (b.status === "saved" || b.status === "text" || b.status === "partial"));
      };
      sw.postMessage({ type: "STATUS" }, [ch.port2]);
    };
    check();
    const t = window.setInterval(check, 3000);
    navigator.serviceWorker.addEventListener("message", check);
    navigator.serviceWorker.addEventListener("controllerchange", check);
    return () => {
      alive = false;
      window.clearInterval(t);
      navigator.serviceWorker.removeEventListener("message", check);
      navigator.serviceWorker.removeEventListener("controllerchange", check);
    };
  }, [slug]);
  if (!saved) return null;
  return (
    <p className="saved-offline" data-testid="saved-offline">
      <span className="saved-offline-dot" aria-hidden="true">✓</span> Saved for offline
    </p>
  );
}
