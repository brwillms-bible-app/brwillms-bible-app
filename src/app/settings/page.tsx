import type { Metadata } from "next";
import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { homeFallback } from "@/lib/returnOrigin";
import { OfflineStorageSettings } from "@/components/offline/OfflineStorageSettings";
import "@/app/offline.css";

export const metadata: Metadata = {
  title: "Settings",
  description: "Emmaus settings, backup and offline storage on this device.",
};

/** /settings: a calm settings page with Backup and the Offline & storage section. */
export default function SettingsPage() {
  return (
    <div className="settings-page" data-testid="settings-page">
      <PageBack fallback={homeFallback()} selfPath="/settings" />
      <div className="settings-grid">
        <section className="offline-card settings-links-card" aria-labelledby="settings-title">
          <h1 id="settings-title" className="offline-title">Settings</h1>
          <p className="offline-note">Everything here stays on this device.</p>
          <nav className="settings-links" aria-label="Settings pages">
            <Link href="/settings/backup" data-testid="settings-page-backup">Backup &amp; move to another device</Link>
            <Link href="/plans">Reading plans</Link>
            <Link href="/progress">Progress</Link>
          </nav>
        </section>
        <OfflineStorageSettings />
      </div>
    </div>
  );
}
