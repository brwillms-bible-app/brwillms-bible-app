"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { applyReviewTour, parseReviewTour } from "@/lib/reviewTour";

function ReviewTourInner() {
  const params = useSearchParams();
  const tour = parseReviewTour(params.get("review"));

  useEffect(() => {
    if (!tour) return;
    applyReviewTour(tour);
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
