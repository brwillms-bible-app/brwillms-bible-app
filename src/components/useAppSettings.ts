"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  SETTINGS_EVENT,
  readAppSettings,
  type AppSettings,
} from "@/lib/appSettings";

/** Starts at defaults (current behavior) so SSR and the first client paint match, then hydrates. */
export function useAppSettings(): AppSettings {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const sync = () => setSettings(readAppSettings());
    sync();
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return settings;
}
