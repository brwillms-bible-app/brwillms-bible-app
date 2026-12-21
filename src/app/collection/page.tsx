import { Suspense } from "react";
import Link from "next/link";
import "@/app/quizzes/quizzes.css";
import { CollectionClient } from "@/components/collection/CollectionClient";
import { CollectionHero } from "@/components/collection/CollectionHero";
import { PageBack } from "@/components/PageBack";

export const metadata = {
  title: "My Album",
  description: "An album of the story that fills as you read.",
};

export default function CollectionPage() {
  return (
    <div className="collection-wrap">
      <PageBack selfPath="/collection" />
      <CollectionHero />
      <p className="collection-quizzes-link">
        <Link href="/quizzes" data-testid="collection-link-quizzes">
          Quizzes
        </Link>
      </p>
      <Suspense fallback={<div className="collection-loading-shell"><p className="muted">Loading your album…</p></div>}>
        <CollectionClient />
      </Suspense>
    </div>
  );
}
