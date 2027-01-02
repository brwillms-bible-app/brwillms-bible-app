"use client";

import { useEffect } from "react";

/**
 * Old transfer links point at /progress#restore=... . Backup and restore now live on
 * /settings/backup, so send those links there and keep the "#" data (never sent to a server).
 */
export function ProgressRestoreRedirect() {
  useEffect(() => {
    const hash = window.location.hash;
    if (/^#restore=/.test(hash) || hash === "#backup") {
      window.location.replace("/settings/backup" + hash);
    }
  }, []);
  return null;
}
