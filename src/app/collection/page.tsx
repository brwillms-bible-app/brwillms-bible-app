import { Suspense } from "react";
import { CollectionClient } from "@/components/collection/CollectionClient";
import { CollectionHero } from "@/components/collection/CollectionHero";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Album",
  description: "An album of the story that fills as you read.",
};

export default function CollectionPage() {
  return (
    <div className="collection-wrap">
      <CollectionHero />
      <Suspense fallback={<p className="muted">Loading your album…</p>}>
        <CollectionClient />
      </Suspense>
    </div>
  );
}
