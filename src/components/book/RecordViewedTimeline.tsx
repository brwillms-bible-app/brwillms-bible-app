"use client";

import { useEffect } from "react";
import { recordViewedTimeline } from "@/lib/collectionProgress";

/** Records that this book's timeline has been viewed. */
export function RecordViewedTimeline({ slug }: { slug: string }) {
  useEffect(() => {
    if (slug) recordViewedTimeline(slug);
  }, [slug]);
  return null;
}
