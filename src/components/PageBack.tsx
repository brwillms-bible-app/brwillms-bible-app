"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BackButton } from "@/components/BackButton";
import { homeFallback, pageBackTarget, type BackTarget } from "@/lib/returnOrigin";

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

function PageBackInner({ fallback, selfPath, floating }: { fallback: BackTarget; selfPath?: string; floating: boolean }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const query = { from: params?.get("from") ?? undefined, via: params?.get("via") ?? undefined };
  const back = pageBackTarget(query, fallback, selfPath ?? pathname ?? undefined);
  return <BackButton href={back.href} label={back.label} floating={floating} />;
}

/**
 * Prominent top Back button for pages that readers navigate into (back-navigation rule, Dec 20, 2026).
 * Goes to the ?from= origin when it is valid, otherwise to the page's natural parent (default Home).
 * Client-side so pages can stay synchronous (no added request-time rendering).
 */
export function PageBack({ fallback, selfPath, floating = true }: { query?: unknown; fallback?: BackTarget; selfPath?: string; floating?: boolean }) {
  const fb = fallback ?? homeFallback();
  return (
    <Suspense fallback={<BackButton href={fb.href} label={fb.label} floating={false} />}>
      <PageBackInner fallback={fb} selfPath={selfPath} floating={floating} />
    </Suspense>
  );
}
