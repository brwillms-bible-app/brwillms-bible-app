"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import type { MapCanvas as MapCanvasComponent } from "./MapCanvas";

/**
 * Performance fix #2 (perf review 2026-12-12): mount maps lazily.
 * Until a map's frame comes near the viewport, only an empty frame of the same height is rendered, so
 * MapCanvas (and its maplibre-gl CSS) is not part of the page's initial client JavaScript, and MapLibre,
 * its worker and the third-party tiles are not fetched for maps the reader never scrolls to.
 * Once mounted, the real MapCanvas renders exactly as before.
 */
const MapCanvasLazy = dynamic(() => import("./MapCanvas").then((m) => m.MapCanvas), {
  ssr: false,
  loading: () => null,
});

/** Start loading a little before the map scrolls into view, so it is ready when the reader reaches it. */
export const LAZY_MAP_ROOT_MARGIN = "300px 0px";

type MapCanvasProps = ComponentProps<typeof MapCanvasComponent>;

export function LazyMapCanvas(props: MapCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);

  useEffect(() => {
    if (mount) return;
    const el = host.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMount(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setMount(true);
        }
      },
      { rootMargin: LAZY_MAP_ROOT_MARGIN },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mount]);

  if (mount) return <MapCanvasLazy {...props} />;
  return (
    <div
      ref={host}
      className="map-frame map-lazy-placeholder"
      style={{ height: props.height ?? 320 }}
      aria-label={props.label}
      role="region"
      data-map-lazy="pending"
    />
  );
}
