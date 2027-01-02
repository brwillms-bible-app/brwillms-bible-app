"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { backButtonText } from "@/components/BackButton";
import { resolveReturnOrigin } from "@/lib/returnOrigin";

function TopicBottomBackInner() {
  const params = useSearchParams();
  const origin = resolveReturnOrigin(params?.get("from") ?? undefined, params?.get("via") ?? undefined);
  if (origin) {
    return (
      <Link href={origin.href} className="meet-jesus-intro-home" data-testid="topic-bottom-back" data-back-link="">
        ← {backButtonText(origin.label)}
      </Link>
    );
  }
  return (
    <Link href="/" className="meet-jesus-intro-home" data-testid="topic-bottom-back">
      ← Back to Home
    </Link>
  );
}

export function TopicBottomBack() {
  return (
    <Suspense
      fallback={
        <Link href="/" className="meet-jesus-intro-home" data-testid="topic-bottom-back">
          ← Back to Home
        </Link>
      }
    >
      <TopicBottomBackInner />
    </Suspense>
  );
}
