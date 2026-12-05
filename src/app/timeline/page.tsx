import type { Metadata } from "next";
import { BibleTimelineView } from "@/components/timeline/BibleTimelineView";

export const metadata: Metadata = { title: "Bible timeline" };

/** One whole-Bible timeline, reached from Home and also shown in My Album. */
export default function TimelinePage() {
  return <BibleTimelineView />;
}
