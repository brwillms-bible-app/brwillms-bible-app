"use client";

import { useEffect } from "react";
import { ErrorRecovery } from "@/components/ErrorRecovery";

/** Route-level error boundary: shown inside the normal layout when a page throws on the server or client. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the digest for debugging without showing raw error text to readers.
    console.error("Emmaus page error", error.digest ?? error.message);
  }, [error]);

  return <ErrorRecovery reset={reset} />;
}
