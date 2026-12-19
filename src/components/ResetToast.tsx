"use client";

import { useEffect, useState } from "react";
import { RESET_TOAST_EVENT, type ResetToastDetail } from "@/lib/settingsEvents";

export function ResetToast() {
  const [toast, setToast] = useState<ResetToastDetail | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ResetToastDetail>).detail;
      if (!detail?.message) return;
      setToast(detail);
    };
    window.addEventListener(RESET_TOAST_EVENT, onToast);
    return () => window.removeEventListener(RESET_TOAST_EVENT, onToast);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <div className="reset-toast" role="status" aria-live="polite" data-testid="reset-toast" data-reset-kind={toast.kind}>
      {toast.message}
    </div>
  );
}
