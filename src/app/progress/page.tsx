import type { Metadata } from "next";
import { PageBack } from "@/components/PageBack";
import { homeFallback } from "@/lib/returnOrigin";
import { SectionHeader } from "@/components/SectionHeader";
import { BibleProgressView } from "@/components/progress/BibleProgressView";
import { ProgressRestoreRedirect } from "@/components/progress/ProgressRestoreRedirect";
import "@/app/progress-workspace.css";
import { buildProgressStructure } from "@/lib/bibleProgressStructure";

export const metadata: Metadata = {
  title: "Progress",
  description: "How far you have read across all 66 books, kept on this device.",
};

/** /progress: reading progress across all 66 books, overall and by section. Read from this device's own storage. */
export default function ProgressPage() {
  return (
    <div className="bible-progress-page" data-testid="bible-progress-page">
      <PageBack fallback={homeFallback()} selfPath="/progress" />
      <SectionHeader title="Progress" subtitle="All 66 books, overall and by section" />
      <BibleProgressView structure={buildProgressStructure()} />
      <ProgressRestoreRedirect />
    </div>
  );
}
