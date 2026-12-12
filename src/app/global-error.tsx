"use client";

import { Cormorant_Garamond } from "next/font/google";
import { ErrorRecovery } from "@/components/ErrorRecovery";
import { SETTINGS_BOOT_SCRIPT } from "@/lib/appSettings";
import "./globals.css";

// Same display font as the root layout, so the error page matches the rest of the app.
const displaySerif = Cormorant_Garamond({
  weight: "600",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-emmaus-display",
});

/** Catches errors thrown by the root layout itself. It must render its own <html> and <body>. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-palette="clay" className={displaySerif.variable}>
      <body>
        {/* Applies the saved Night setting before paint, as the root layout does. */}
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT }} />
        <main id="main-content" className="status-page-main">
          <ErrorRecovery reset={reset} />
        </main>
      </body>
    </html>
  );
}
