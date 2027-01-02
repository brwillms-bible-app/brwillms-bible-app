import type { Metadata } from "next";
import { PageBack } from "@/components/PageBack";
import { ProgressBackup } from "@/components/progress/ProgressBackup";
import "@/app/progress-backup.css";

export const metadata: Metadata = {
  title: "Backup & move to another device",
  description: "Copy, download or restore your Emmaus progress on this device. No account needed.",
};

/** /settings/backup: backup, sync code and move-to-another-device controls, moved off the Progress page. */
export default function BackupSettingsPage() {
  return (
    <div className="backup-settings-page" data-testid="backup-settings-page">
      <PageBack fallback={{ href: "/progress", label: "Progress", origin: "progress" }} selfPath="/settings/backup" />
      <ProgressBackup />
    </div>
  );
}
