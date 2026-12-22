"use client";

import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import { LISTENING_EVENT } from "@/lib/listeningProgress";
import {
  MEET_JESUS_PROGRESS_EVENT,
  meetJesusHomeState,
  readMeetJesusHomeState,
  type MeetJesusHomeState,
} from "@/lib/meetJesusProgress";

/** Nothing finished: what the server renders and what a first-time visitor sees. */
export const MEET_JESUS_UNTOUCHED: MeetJesusHomeState = meetJesusHomeState({});

/**
 * Live Meet Jesus progress for Home. Starts "untouched" so the server render and hydration match; the
 * pre-paint boot script (meetJesusBootScript) hides a finished block with CSS until this catches up.
 */
export function useMeetJesusHome(): MeetJesusHomeState {
  const [state, setState] = useState<MeetJesusHomeState>(MEET_JESUS_UNTOUCHED);
  useEffect(() => {
    const sync = () => {
      const next = readMeetJesusHomeState();
      setState(next);
      const root = document.documentElement;
      if (next.allDone) root.setAttribute("data-mj-home", "done");
      else root.removeAttribute("data-mj-home");
    };
    sync();
    const events = [LISTENING_EVENT, COLLECTION_PROGRESS_EVENT, MEET_JESUS_PROGRESS_EVENT, "storage", "pageshow", "focus"];
    events.forEach((name) => window.addEventListener(name, sync));
    return () => events.forEach((name) => window.removeEventListener(name, sync));
  }, []);
  return state;
}
