"use client";

import { useLayoutEffect } from "react";
import { DEFAULT_PALETTE, isAppPalette, type AppPalette } from "@/lib/paletteKeys";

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
    // Layout SetPalette stays mounted with clay and will not re-run on
    // navigation, so a scene palette would otherwise leak onto Home and
    // other hubs. Reset to the home key when this page unmounts; the next
    // page's SetPalette then applies its own key before paint.
    return () => {
      applyPalette(DEFAULT_PALETTE);
    };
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
