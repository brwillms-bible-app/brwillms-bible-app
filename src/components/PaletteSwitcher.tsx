"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

const LABELS: Record<string, string> = {
  night: "Exploration · Night Sky",
  clay: "Exploration · Earthy Clay",
  gospels: "Exploration · Morning Light",
  eden: "Exploration · Garden",
};

function PaletteApplier() {
  const params = useSearchParams();
  const palette = (params.get("palette") ?? "").toLowerCase();
  const label = LABELS[palette];

  useEffect(() => {
    const root = document.documentElement;
    if (label) root.setAttribute("data-palette", palette);
    else root.removeAttribute("data-palette");
    return () => root.removeAttribute("data-palette");
  }, [palette, label]);

  if (!label) return null;
  return <div className="palette-badge">{label}</div>;
}

export function PaletteSwitcher() {
  return (
    <Suspense fallback={null}>
      <PaletteApplier />
    </Suspense>
  );
}
