"use client";

import { useLayoutEffect } from "react";
import {
  SETTINGS_EVENT,
  applySettingsToDocument,
  readAppSettings,
} from "@/lib/appSettings";

export function ApplySettingsClient() {
  useLayoutEffect(() => {
    const sync = () => applySettingsToDocument(readAppSettings());
    sync();
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return null;
}
