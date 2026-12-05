"use client";

import { useLayoutEffect } from "react";
import { DEFAULT_PALETTE, isAppPalette, type AppPalette } from "@/lib/palette";

function applyPalette(palette: AppPalette) {
  document.documentElement.setAttribute("data-palette", palette);
}

function SetPaletteClient({ palette }: { palette: AppPalette }) {
  useLayoutEffect(() => {
    let next = palette;
    if (process.env.NODE_ENV !== "production") {
      const params = new URLSearchParams(window.location.search);
      const override = params.get("palette");
      if (isAppPalette(override)) next = override;
    }
    applyPalette(next);
  }, [palette]);
  return null;
}

/** Sets the era palette on <html> before paint. Dev-only ?palette= override. */
export function SetPalette({ palette }: { palette: AppPalette }) {
  const safe: AppPalette = isAppPalette(palette) ? palette : DEFAULT_PALETTE;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.setAttribute("data-palette",${JSON.stringify(safe)});`,
        }}
      />
      <SetPaletteClient palette={safe} />
    </>
  );
}
