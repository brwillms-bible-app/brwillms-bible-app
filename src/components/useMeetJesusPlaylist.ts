"use client";

import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import { LISTENING_EVENT } from "@/lib/listeningProgress";
import { MEET_JESUS_PROGRESS_EVENT } from "@/lib/meetJesusProgress";
import { LAST_SCENE_EVENT } from "@/lib/continueProgress";
import { readMeetJesusPlaylistState, type MeetJesusPlaylistState } from "@/lib/meetJesusStarted";

const INITIAL: MeetJesusPlaylistState = { started: false, allDone: false, currentId: "water-into-wine", verse: null };

/** Live "has the reader started the Meet Jesus playlist" state for Home. Server render assumes not started. */
export function useMeetJesusPlaylist(): MeetJesusPlaylistState {
  const [state, setState] = useState<MeetJesusPlaylistState>(INITIAL);
  useEffect(() => {
    const sync = () => setState(readMeetJesusPlaylistState());
    sync();
    const events = [LISTENING_EVENT, COLLECTION_PROGRESS_EVENT, MEET_JESUS_PROGRESS_EVENT, LAST_SCENE_EVENT, "storage", "pageshow", "focus"];
    events.forEach((n) => window.addEventListener(n, sync));
    return () => events.forEach((n) => window.removeEventListener(n, sync));
  }, []);
  return state;
}
