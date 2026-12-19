import type { Metadata } from "next";
import { BackButton } from "@/components/BackButton";
import { SectionHeader } from "@/components/SectionHeader";
import { BibleProgressView } from "@/components/progress/BibleProgressView";
import { ProgressBackup } from "@/components/progress/ProgressBackup";
import "@/app/progress-backup.css";
import { buildProgressStructure } from "@/lib/bibleProgressStructure";

export const metadata: Metadata = {
  title: "Progress",
  description: "How far you have read across all 66 books, kept on this device.",
};

/** /progress: reading progress across all 66 books, overall and by section. Read from this device's own storage. */
export default function ProgressPage() {
  return (
    <div className="bible-progress-page" data-testid="bible-progress-page">
      <BackButton href="/" label="Home" />
      <SectionHeader title="Progress" subtitle="All 66 books, overall and by section" />
      <BibleProgressView structure={buildProgressStructure()} />
      <ProgressBackup />
    </div>
  );
}
