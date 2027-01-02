import { Suspense } from "react";
import "@/app/quizzes/quizzes.css";
import { CollectionClient } from "@/components/collection/CollectionClient";

export const metadata = {
  title: "My Album",
  description: "An album of the story that fills as you read.",
};

export default function CollectionPage() {
  return (
    <div className="collection-wrap">
      <Suspense fallback={<div className="collection-loading-shell"><p className="muted">Loading your album…</p></div>}>
        <CollectionClient />
      </Suspense>
    </div>
  );
}
