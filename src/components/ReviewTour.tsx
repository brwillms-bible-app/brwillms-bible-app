"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { parseReviewTour } from "@/lib/reviewTourIds";

function ReviewTourInner() {
  const params = useSearchParams();
  const tour = parseReviewTour(params.get("review"));

  useEffect(() => {
    if (!tour) return;
    // Load the seeding code (and the data it needs) only when a review link is actually open.
    let cancelled = false;
    void import("@/lib/reviewTour").then(({ applyReviewTour }) => {
      if (!cancelled) applyReviewTour(tour);
    });
    return () => {
      cancelled = true;
    };
  }, [tour]);

  return null;
}

export function ReviewTour() {
  return (
    <Suspense fallback={null}>
      <ReviewTourInner />
    </Suspense>
  );
}
