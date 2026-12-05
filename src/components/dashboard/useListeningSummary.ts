"use client";

import { useEffect, useState } from "react";
import {
  LISTENING_EVENT,
  readListening,
  summarizeListening,
  type ListeningSummary,
} from "@/lib/listeningProgress";

const EMPTY: ListeningSummary = { scenesHeard: 0, scenesCompleted: 0, totalSeconds: 0, minutes: 0 };

export function useListeningSummary(): ListeningSummary {
  const [summary, setSummary] = useState<ListeningSummary>(EMPTY);
  useEffect(() => {
    const sync = () => setSummary(summarizeListening(readListening()));
    sync();
    window.addEventListener(LISTENING_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener(LISTENING_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  return summary;
}
