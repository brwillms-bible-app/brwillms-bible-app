import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // Component render tests (tests/john-1-6) need JSX transformed; tsconfig keeps jsx: preserve for Next.
  oxc: { jsx: { runtime: "automatic" } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // `server-only` throws outside the React Server bundle; stub it for unit tests.
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
});
