"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapRegion } from "@/lib/content";
import { PIN_HIT_RADIUS, placeLabels, shortMapLabel, shortRegionLabel, spreadPinsFully } from "@/lib/mapDeclutter";
import { labelConnector } from "@/lib/mapLabelConnectors";
import { mapPinHasPopupContent } from "@/lib/mapPinPopup";
import type { InHistoryEntry } from "@/lib/inHistory";
import "@/app/in-history.css";
import { MAX_LABELED_MAP_POINTS } from "@/lib/mapPoints";
import { basemapDuplicateNames, mergeRegionsIntoPlaces } from "@/lib/mapPlaceStandard";
import { areaCenter, areasToGeoJson, type MapArea } from "@/lib/mapAreas";
import { popupShiftToFit } from "@/lib/mapPopupFrame";
import { cardCoverage, cardNeedsBetterSide, type CoverTarget } from "@/lib/mapCardCoverage";
import { mapClickIsTap, startMapTapGesture, trackMapTapGesture, type MapTapGesture } from "@/lib/mapPinTap";
import { layerFitPlan } from "@/lib/mapLayerFit";

/** Swappable vector tile style (public, safe for the browser). Default: OpenFreeMap "liberty" (free, no key). */
export const MAP_STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

/** Camera padding keeps pins and labels out of the compact attribution corner (bottom-right). */
export const MAP_CAMERA_PADDING = { top: 48, bottom: 80, left: 56, right: 80 };
/** Extra room on region overviews so chips and edge pins (Egypt/Memphis) are not clipped. */
export const MAP_REGION_PADDING = { top: 56, bottom: 96, left: 108, right: 96 };
/** On a narrow column, use less padding so the map does not zoom out into a tight cluster. */
export const MAP_REGION_PADDING_NARROW = { top: 36, bottom: 56, left: 64, right: 60 };
/** Route maps need a little extra side room so the end-of-line label (e.g. Goshen) is not clipped. */
export const MAP_ROUTE_PADDING = { top: 48, bottom: 80, left: 88, right: 88 };

export function regionPaddingForSize(width: number) {
  return width > 0 && width < 500 ? MAP_REGION_PADDING_NARROW : MAP_REGION_PADDING;
}
/** Close-up maps fit their pins snugly: room for the zoom buttons (top-right) and labels under pins. */
export const MAP_TIGHT_PADDING = { top: 36, bottom: 52, left: 44, right: 60 };
/** Close-up maps zoom in as far as this while still showing every pin. */
export const MAP_TIGHT_MAX_ZOOM = 14;
/** Wide screens (>= 1200px): region overviews may zoom in this far to fit their places and routes. */
export const WIDE_OVERVIEW_MAX_ZOOM = 8;
/** Pill overlays center on one place at this zoom (or the map's own zoom if tighter). */
export const MAP_PLACE_FOCUS_ZOOM = 9.5;
/** Crowded maps keep pins this far apart (the compact tap area is 36px), so neighboring taps never overlap. */
export const CROWDED_PIN_SPACING = 38;
/** Popup must sit above pins, labels, route lines, and attribution. */
export const MAP_POPUP_Z_INDEX = 30;
/** Raised pins stay below the popup. */
export const MAP_PIN_Z_MAX = 8;
/** Close-up maps hide basemap place/POI/road names so our short labels stay readable. */
export const CLOSEUP_BASEMAP_LABEL = /^(label_|poi_|highway-name|highway-shield|road_shield|airport)/;
/** Region overviews keep major country names but drop cities, POIs, shields, and small countries (e.g. Kuwait). */
export const OVERVIEW_BASEMAP_LABEL = /^(label_village|label_town|label_city|label_city_capital|label_other|label_state|poi_r|poi_transit|highway-shield|road_shield|label_country_3)/;

function thinBasemapLabels(map: import("maplibre-gl").Map, tight: boolean) {
  // Close-ups drop basemap place/POI/road names. Every region overview (not only
  // maps with region chips) drops cities, towns, POIs, and small-country labels
  // so those names are not mistaken for always-on pin labels (e.g. John).
  const pattern = tight ? CLOSEUP_BASEMAP_LABEL : OVERVIEW_BASEMAP_LABEL;
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type !== "symbol" || !pattern.test(layer.id)) continue;
    // Keep water names on close-ups; they rarely collide with our pins and help orientation.
    if (tight && /water|ocean|sea|lake|river/.test(layer.id)) continue;
    map.setLayoutProperty(layer.id, "visibility", "none");
  }
}

/** Hide a basemap country name that already appears as an app pill (e.g. "Egypt"). */
function muteBasemapDuplicates(map: import("maplibre-gl").Map, names: string[]) {
  if (names.length === 0) return;
  const blocked = names.map((name) => name.toLowerCase());
  const nameExpr = ["downcase", ["to-string", ["coalesce", ["get", "name:en"], ["get", "name"], ""]]];
  const notDuplicate = ["!", ["in", nameExpr, ["literal", blocked]]];
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type !== "symbol" || !/^label_country/.test(layer.id)) continue;
    try {
      const current = map.getFilter(layer.id);
      const next = current ? ["all", current, notDuplicate] : notDuplicate;
      map.setFilter(layer.id, next as never);
    } catch {
      // Leave the tile label; the bordered app pill still reads as the control.
    }
  }
}


/** Screen-space boxes for MapLibre controls so labels stay out from under them. */
function controlObstacles(map: { getContainer: () => HTMLElement }, canvas: HTMLElement): { left: number; top: number; right: number; bottom: number }[] {
  const origin = canvas.getBoundingClientRect();
  const boxes: { left: number; top: number; right: number; bottom: number }[] = [];
  for (const sel of [".maplibregl-ctrl-top-right", ".maplibregl-ctrl-bottom-right", ".maplibregl-ctrl-top-left", ".maplibregl-ctrl-bottom-left"]) {
    const el = map.getContainer().querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    boxes.push({
      left: r.left - origin.left - 4,
      top: r.top - origin.top - 4,
      right: r.right - origin.left + 4,
      bottom: r.bottom - origin.top + 4,
    });
  }
  return boxes;
}

export interface MapPlaceScene {
  id: string;
  title: string;
}

export interface MapMarker {
  name: string;
  lng: number;
  lat: number;
  kind?: "start" | "end" | "stop";
  /** Short note shown in the pin popup, e.g. "Boats came from here (John 6:23)". */
  note?: string;
  /** Related scenes listed in the pin popup. Omitted pins keep the plain note popup. */
  scenes?: MapPlaceScene[];
  /** Verified outside historical witnesses & archaeology for this map pin. */
  inHistory?: InHistoryEntry[];
}

/** A named, colored polyline drawn on the map (hub overviews may pass several). */
export interface MapRoutePath {
  id: string;
  color: string;
  coordinates: [number, number][];
}

/** Details for one place, shown in the card below the map when its pin or pill is tapped. */
interface PlaceInfo {
  name: string;
  note?: string;
  scenes?: MapPlaceScene[];
  inHistory?: InHistoryEntry[];
  action?: { label: string; onClick: () => void };
}

interface Props {
  markers: MapMarker[];
  /** Optional single route polyline as [lng, lat] pairs (scene journey cards). */
  path?: [number, number][];
  /** Optional colored polylines; when present, each journey is drawn in its own color. */
  paths?: MapRoutePath[];
  /** Optional tappable region labels (e.g. Hill Country of Canaan). */
  regions?: MapRegion[];
  /**
   * Optional soft shaded areas drawn under the pins (for example the Genesis 10 lands of Japheth, Ham and
   * Shem). Not tappable and never drawn over the pins; each area's name is shown subtly in its own color.
   */
  areas?: MapArea[];
  /**
   * Places that get a bordered, tappable pill next to the rust pin (the 2–3 focus names on a crowded
   * map). Other pins stay tappable and show their name in the card instead. Tapping a pill opens the
   * same card as tapping the pin.
   */
  pillPlaces?: string[];
  /**
   * Crowded maps (many pins close together): pins get a slightly smaller tap area and are kept at least this
   * many pixels apart, so tapping the center of one pin always opens that pin and not its neighbor.
   */
  crowded?: boolean;
  /** Called when the reader asks to open a region's close-up map. */
  onOpenRegion?: (region: MapRegion) => void;
  center?: [number, number];
  zoom?: number;
  height?: number;
  label: string;
  /** Rendered if WebGL or the tile style cannot load. */
  fallback: React.ReactNode;
  /** When set, open this pin's popup after the map loads and center on it. */
  openPlace?: string;
  /** When two or more names are given, fit those pins together instead of opening one popup. */
  openPlaces?: string[];
  /**
   * "tight" (close-up maps): fit the camera to the pins with small padding and zoom in up to
   * MAP_TIGHT_MAX_ZOOM. "default" keeps the region-overview framing (routes included, capped at `zoom`).
   */
  fit?: "default" | "tight";
  /**
   * Extra points the camera should keep in view (usually every place on this map), so a lone pin
   * such as the Sea of Galilee is framed with its shoreline towns instead of open water.
   */
  frame?: [number, number][];
  /**
   * Option 4 (crowded maps): quiet micro-dots. Unselected pins shrink to small, low-contrast dots with no
   * name pills. `layerPlaces` lists the active story layer's places, which show as full-color dots; null or
   * undefined (the "All" chip) keeps every unselected pin quiet. Tapping a pin spotlights it: gold halo pin,
   * crisp name pill (with its connector line when the pill is moved), and `onSpotlight` tells the parent.
   */
  density?: { layerPlaces?: string[] | null; spotlight?: string | null; onSpotlight?: (name: string | null) => void };
  /**
   * Signature places in priority order (usually the map's focus places). On load, and whenever the active
   * filter chip changes, the first of these in the active filter is pre-selected so the detail card below
   * the map never starts blank. Falls back to the first place in the active filter.
   */
  signaturePlaces?: string[];
}

const DEFAULT_ROUTE_COLOR = "#a5502e";

/** Dense phone maps: short pill text ("Peniel / Jabbok" → "Peniel", "Mizpah (Gilead)" → "Mizpah", "Ai (traditional site)" → "Ai"). */
export function compactMapLabel(name: string): string {
  let text = shortMapLabel(name).replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (text.includes(" / ")) text = text.split(" / ")[0]!.trim();
  return text || shortMapLabel(name);
}

/**
 * Dense phone maps: stack the compact name pills in tidy columns down the left and right edges of the
 * map, each side ordered top-to-bottom by its pin, with leader lines back to the pins. Keeps pills from
 * piling on each other or covering the middle of the map. Returns offsets [dx, dy] from each pin to its
 * pill's top-center (same convention as placeLabels), or null when the pills cannot fit.
 */
/** Minimum clear gap (px) between neighbouring pills stacked in an edge column. */
export const MIN_COLUMN_GAP = 8;
/** Largest gap (px) between neighbouring pills in an edge column, so short columns stay grouped. */
export const MAX_COLUMN_GAP = 22;

/**
 * Maps standard v5 stepping order (Barry + Fab Five, Dec 20, 2026): down the left column (or left half)
 * top-to-bottom, then down the right column (or right half) top-to-bottom. x/y are each pill's visual
 * center; ties on y break by x ascending. Stop 1 / N is the first entry (the top-left pill).
 */
export function visualStepOrder(
  pills: { name: string; x: number; y: number }[],
  frameWidth: number,
): string[] {
  const mid = frameWidth / 2;
  const byPos = (a: { x: number; y: number }, b: { x: number; y: number }) => a.y - b.y || a.x - b.x;
  const left = pills.filter((p) => p.x < mid).sort(byPos);
  const right = pills.filter((p) => p.x >= mid).sort(byPos);
  return [...left, ...right].map((p) => p.name);
}

export function edgeColumnLabels(
  pins: { x: number; y: number }[],
  boxes: { width: number; height: number }[],
  frame: { width: number; height: number },
  obstacles: { left: number; top: number; right: number; bottom: number }[] = [],
): ([number, number] | null)[] | null {
  const n = pins.length;
  if (n === 0) return null;
  const margin = 3;
  const idx = pins.map((_, i) => i).sort((a, b) => pins[a].x - pins[b].x || pins[a].y - pins[b].y);
  const sides: number[][] = [idx.slice(0, Math.ceil(n / 2)), idx.slice(Math.ceil(n / 2))];
  const out: ([number, number] | null)[] = pins.map(() => null);
  for (let side = 0; side < 2; side++) {
    const list = sides[side].slice().sort((a, b) => pins[a].y - pins[b].y);
    if (list.length === 0) continue;
    const colW = Math.max(...list.map((i) => boxes[i].width));
    if (colW > frame.width / 2 - margin * 2) return null;
    const cx = side === 0 ? margin + colW / 2 : frame.width - margin - colW / 2;
    const colL = cx - colW / 2;
    const colR = cx + colW / 2;
    // Vertical room: stay clear of controls (zoom buttons, attribution) that sit in this edge column.
    let top = margin;
    let bottom = frame.height - margin;
    for (const o of obstacles) {
      if (o.right < colL || o.left > colR) continue;
      if ((o.top + o.bottom) / 2 < frame.height / 2) top = Math.max(top, o.bottom + 2);
      else bottom = Math.min(bottom, o.top - 2);
    }
    const hs = list.map((i) => boxes[i].height);
    const sumH = hs.reduce((a, b) => a + b, 0);
    const gaps = list.length - 1;
    const avail = bottom - top;
    if (sumH + MIN_COLUMN_GAP * gaps > avail) return null;
    // Spread the pills evenly down the whole usable column height, so neighbouring pills always keep a
    // comfortable, even gap instead of bunching up next to clustered pins.
    const step = gaps > 0 ? Math.min((avail - sumH) / gaps, sumH / list.length + MAX_COLUMN_GAP) : 0;
    const used = sumH + step * gaps;
    let y = top + (avail - used) / 2;
    const tops: number[] = [];
    list.forEach((i, k) => {
      tops.push(y);
      y += hs[k] + step;
    });
    list.forEach((i, k) => {
      out[i] = [Math.round(cx - pins[i].x), Math.round(tops[k] - pins[i].y)];
    });
  }
  return out;
}

function routesToDraw(path?: [number, number][], paths?: MapRoutePath[]): MapRoutePath[] {
  if (paths && paths.length > 0) return paths.filter((route) => route.coordinates.length > 1);
  if (path && path.length > 1) {
    return [{ id: "route", color: DEFAULT_ROUTE_COLOR, coordinates: path }];
  }
  return [];
}

function collapseAttribution(container: HTMLElement) {
  const el = container.querySelector(".maplibregl-ctrl-attrib");
  if (!el) return;
  el.classList.add("maplibregl-compact");
  el.classList.remove("maplibregl-compact-show");
}

/** MapLibre GL JS map with markers and one or more dashed route lines. */
export function MapCanvas({ markers, path, paths, regions, areas, pillPlaces, crowded, onOpenRegion, center, zoom, height = 320, label, fallback, openPlace, openPlaces, fit = "default", frame, density, signaturePlaces }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const popupLayer = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const densityRef = useRef(density);
  densityRef.current = density;
  const applyDensityRef = useRef<(() => void) | null>(null);
  const fitLayerRef = useRef<(() => void) | null>(null);
  const wideRefitRef = useRef<(() => void) | null>(null);
  const pendingLayerFitRef = useRef(false);
  const lastLayerKeyRef = useRef<string | null>(null);
  const densityOn = Boolean(density);
  const densityLayerKey = density?.layerPlaces ? density.layerPlaces.join("|") : "";
  const densitySpotlight = density?.spotlight ?? null;
  // Every map (Barry's map standard, Dec 20, 2026): place pills stay visible all the time, and tapping a
  // pin or pill shows that place's details in a card BELOW the map picture, never in a popup over the art.
  // Tapping another pin switches the card; tapping the selected pin or pill again keeps it open.
  const [picked, setPicked] = useState<string | null>(null);
  const [placeInfos, setPlaceInfos] = useState<Record<string, PlaceInfo>>({});
  const selectedName = density ? densitySpotlight : picked;
  // Visual stepping order of the pills as laid out on the map (left column/half top-to-bottom, then right).
  const [visualOrder, setVisualOrder] = useState<string[]>([]);
  const setVisualOrderRef = useRef(setVisualOrder);
  setVisualOrderRef.current = setVisualOrder;
  const visualKey = visualOrder.join("|");
  const selectedRef = useRef<string | null>(selectedName);
  selectedRef.current = selectedName;
  const highlightRef = useRef<(() => void) | null>(null);
  const updateLeadersRef = useRef<(() => void) | null>(null);
  // While the selection is still the automatic default (top-left stop), follow the visual order if the
  // layout settles differently (late tiles, resize, camera fit). Any tap, step, or close ends that.
  const autoDefaultRef = useRef(false);
  const choosePlace = (name: string | null) => {
    autoDefaultRef.current = false;
    if (densityRef.current) densityRef.current.onSpotlight?.(name);
    else setPicked(name);
  };
  const choosePlaceRef = useRef(choosePlace);
  choosePlaceRef.current = choosePlace;
  useEffect(() => {
    highlightRef.current?.();
  }, [selectedName]);
  // Places shown in the detail card's Prev / Next order: the active filter's places, in map order.
  const layerPlaces = density?.layerPlaces ?? null;
  const layerPlacesKey = layerPlaces ? layerPlaces.join("|") : "";
  const allPlaceNames = Object.keys(placeInfos);
  const orderedNames = visualOrder.length > 0 ? [...visualOrder, ...allPlaceNames.filter((n) => !visualOrder.includes(n))] : allPlaceNames;
  const navPlaces = layerPlaces ? orderedNames.filter((n) => layerPlaces.includes(n)) : orderedNames;
  const defaultKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (allPlaceNames.length === 0 || visualOrder.length === 0) return;
    const key = layerPlacesKey;
    if (defaultKeyRef.current === key) return;
    const first = defaultKeyRef.current === null;
    defaultKeyRef.current = key;
    // A deep link that opens one place keeps that place on first load.
    if (first && openPlace && allPlaceNames.includes(openPlace)) {
      choosePlaceRef.current(openPlace);
      return;
    }
    // D5 (Dec 21, 2026): pre-select the map's signature place (first focus place in the active filter) so the
    // default is the same on every screen size; the top-left visual stop shifted with the camera fit
    // (Haran at 1440, Canaan at 3440). Falls back to the first place in the active filter.
    const pool = navPlaces.length > 0 ? navPlaces : allPlaceNames;
    choosePlaceRef.current(signatureDefault(pool));
    autoDefaultRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeInfos, layerPlacesKey, visualKey]);
  const signatureDefault = (pool: string[]) =>
    (signaturePlaces ?? []).find((n) => pool.includes(n) && allPlaceNames.includes(n)) ?? pool[0] ?? null;
  const navKey = navPlaces.join("|");
  const navPlacesRef = useRef(navPlaces);
  navPlacesRef.current = navPlaces;
  useEffect(() => {
    if (!autoDefaultRef.current || visualOrder.length === 0) return;
    const pool = navPlacesRef.current;
    const want = signatureDefault(pool);
    if (pool.length > 0 && selectedRef.current !== want) choosePlaceRef.current(want);
    autoDefaultRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visualKey, navKey]);
  const stepPlace = (dir: 1 | -1) => {
    const list = navPlaces.length > 0 ? navPlaces : allPlaceNames;
    if (list.length === 0) return;
    const at = selectedName ? list.indexOf(selectedName) : -1;
    const next = at < 0 ? (dir === 1 ? 0 : list.length - 1) : (at + dir + list.length) % list.length;
    choosePlaceRef.current(list[next]);
  };
  useEffect(() => {
    applyDensityRef.current?.();
    // Auto-fit only when the reader picks a different filter chip, never on a spotlight tap or re-render,
    // so a manual zoom or pan afterwards stays exactly where the reader left it.
    if (!densityOn) return;
    if (lastLayerKeyRef.current === null) {
      lastLayerKeyRef.current = densityLayerKey;
      return;
    }
    if (lastLayerKeyRef.current === densityLayerKey) return;
    lastLayerKeyRef.current = densityLayerKey;
    if (fitLayerRef.current) fitLayerRef.current();
    else pendingLayerFitRef.current = true;
  }, [densityOn, densityLayerKey, densitySpotlight]);

  useEffect(() => {
    if (!container.current) return;
    const popupHost = popupLayer.current;
    let instance: import("maplibre-gl").Map | undefined;
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    import("maplibre-gl")
      .then((maplibregl) => {
        if (cancelled || !container.current) return;
        const root = container.current;
        maplibregl.setWorkerUrl("/vendor/maplibre/maplibre-gl-worker.mjs");
        let m: import("maplibre-gl").Map;
        try {
          m = new maplibregl.Map({
            container: root,
            style: MAP_STYLE_URL,
            center: center ?? [markers[0].lng, markers[0].lat],
            zoom: zoom ?? 5,
            attributionControl: false,
            cooperativeGestures: true,
          });
        } catch {
          setFailed(true);
          return;
        }
        instance = m;
        resizeObserver = new ResizeObserver(() => {
          if (cancelled) return;
          m.resize();
          wideRefitRef.current?.();
        });
        resizeObserver.observe(root);
        m.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        const tight = fit === "tight";
        const drawn = routesToDraw(path, paths);
        const frameWidth = root.clientWidth;
        const padding = tight
          ? drawn.length
            ? { top: 48, bottom: 60, left: 52, right: 72 }
            : MAP_TIGHT_PADDING
          : regions?.length
            ? regionPaddingForSize(frameWidth)
            : drawn.length
              ? MAP_ROUTE_PADDING
              : MAP_CAMERA_PADDING;
        const keepCollapsed = () => collapseAttribution(m.getContainer());
        // Collapse on first load only so a tap can still expand the credit list.
        m.on("load", keepCollapsed);
        const applyBasemap = () => thinBasemapLabels(m, tight);
        m.on("load", applyBasemap);
        if (m.loaded()) applyBasemap();
        keepCollapsed();
        m.on("error", (e) => {
          if (!m.isStyleLoaded() && /style|fetch/i.test(String(e?.error?.message ?? ""))) setFailed(true);
        });

        const focusNames = (openPlaces?.length ? openPlaces : openPlace ? [openPlace] : []).filter(Boolean);
        const focusPoints = markers
          .filter((p) => focusNames.includes(p.name))
          .map((p) => [p.lng, p.lat] as [number, number]);
        const pinPoints = [
          ...markers.map((p) => [p.lng, p.lat] as [number, number]),
          ...(regions ?? []).map((r) => [r.lng, r.lat] as [number, number]),
          ...(areas ?? []).map((a) => areaCenter(a)),
        ];
        // Close-ups frame their own pins plus any already-clipped in-bounds route
        // (so an arrival line and its end pin stay on screen). A combined glance
        // pill fits only the named pins.
        // A single framing-only focus (openPlaces with one name and no openPlace card) is shown
        // among its neighbors: the focus plus the frame points (and the other pins when no frame
        // is given). Never a lone close-up, never off-screen, and never with its card opened.
        const singleFrameOnly = focusPoints.length === 1 && !openPlace;
        const points: [number, number][] =
          focusPoints.length >= 2 ? focusPoints
          : singleFrameOnly && frame && frame.length >= 1 ? [...focusPoints, ...frame]
          : singleFrameOnly ? [...focusPoints, ...pinPoints, ...drawn.flatMap((route) => route.coordinates)]
          : tight && pinPoints.length >= 1
            ? [...pinPoints, ...(frame ?? []), ...drawn.flatMap((route) => route.coordinates)]
          : [...drawn.flatMap((route) => route.coordinates), ...pinPoints, ...(frame ?? [])];
        // Wide screens / Map Dashboard (Barry, Dec 21, 2026: "Should it be that zoomed out as a default?"):
        // region overviews capped their fitBounds at the map's own `zoom` (e.g. 4), which was tuned for a small
        // phone frame; on a 1280-1974px frame that same zoom shows Europe to India. On viewports >= 1200px let
        // the overview fit its places and routes, and re-fit after the frame is resized (dashboard open/close)
        // unless the reader has panned or zoomed by hand. Phones and tablets keep the original framing.
        const wideFraming = () => typeof window !== "undefined" && window.innerWidth >= 1200;
        let readerMovedCamera = false;
        const markReaderMove = (e: { originalEvent?: unknown }) => {
          if (e?.originalEvent) readerMovedCamera = true;
        };
        m.on("movestart", markReaderMove);
        m.on("zoomstart", markReaderMove);
        const overviewMaxZoom = () => (wideFraming() ? Math.max(zoom ?? 0, WIDE_OVERVIEW_MAX_ZOOM) : zoom ?? 7.5);
        const widePadding = () => {
          if (!wideFraming() || tight || drawn.length === 0 && !regions?.length) return padding;
          const side = Math.round(Math.min(140, Math.max(96, root.clientWidth * 0.09)));
          const vert = Math.round(Math.min(120, Math.max(72, root.clientHeight * 0.09)));
          return { top: vert, bottom: vert + 12, left: side, right: side };
        };
        const applyCamera = () => {
          if (points.length >= 1) {
            const bounds = points.reduce(
              (b, p) => b.extend(p),
              new maplibregl.LngLatBounds(points[0], points[0]),
            );
            m.fitBounds(bounds, {
              padding: widePadding(),
              duration: 0,
              maxZoom: tight ? (points.length > 1 ? MAP_TIGHT_MAX_ZOOM : Math.max(zoom ?? 0, 10)) : overviewMaxZoom(),
            });
          }
          keepCollapsed();
        };
        let wideSize = { w: root.clientWidth, h: root.clientHeight };
        wideRefitRef.current = () => {
          const size = { w: root.clientWidth, h: root.clientHeight };
          if (size.w === wideSize.w && size.h === wideSize.h) return;
          wideSize = size;
          if (!wideFraming() || readerMovedCamera || size.w < 4 || size.h < 4) return;
          if (focusPoints.length === 1 && !singleFrameOnly) return;
          window.setTimeout(() => {
            if (!cancelled) applyCamera();
          }, 0);
        };
        // A single openPlace focus is framed later by its reveal (which also opens its card).
        // A single framing-only focus has no reveal, so fit the camera here instead.
        if (focusPoints.length !== 1 || singleFrameOnly) {
          if (m.loaded()) applyCamera();
          else m.once("load", applyCamera);
        }

        if (areas?.length) {
          const addAreas = () => {
            if (m.getSource("map-areas")) return;
            m.addSource("map-areas", { type: "geojson", data: areasToGeoJson(areas) });
            // Under the basemap's own names, so shading never covers labels, pins, or routes.
            const firstSymbol = m.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id;
            m.addLayer(
              { id: "map-areas-fill", type: "fill", source: "map-areas", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.26 } },
              firstSymbol,
            );
            m.addLayer(
              {
                id: "map-areas-line",
                type: "line",
                source: "map-areas",
                layout: { "line-join": "round" },
                paint: { "line-color": ["get", "color"], "line-width": 1.5, "line-opacity": 0.65, "line-dasharray": [2, 2] },
              },
              firstSymbol,
            );
          };
          if (m.isStyleLoaded()) addAreas();
          else m.once("load", addAreas);
        }

        if (drawn.length > 0) {
          m.on("load", () => {
            for (const route of drawn) {
              const sourceId = `route-${route.id}`;
              if (m.getSource(sourceId)) continue;
              m.addSource(sourceId, {
                type: "geojson",
                data: {
                  type: "Feature",
                  properties: {},
                  geometry: { type: "LineString", coordinates: route.coordinates },
                },
              });
              m.addLayer({
                id: `${sourceId}-casing`,
                type: "line",
                source: sourceId,
                layout: { "line-cap": "round", "line-join": "round" },
                paint: { "line-color": "#ffffff", "line-width": 7, "line-opacity": 0.9 },
              });
              m.addLayer({
                id: sourceId,
                type: "line",
                source: sourceId,
                layout: { "line-cap": "round", "line-join": "round" },
                paint: { "line-color": route.color, "line-width": 4, "line-dasharray": [1.5, 1.5] },
              });
            }
          });
        }
        // Pins stay above labels, but never above the popup (MAP_PIN_Z_MAX < MAP_POPUP_Z_INDEX).
        // MapLibre only toggles the popup when the click target is the pin or region element.
        let pinZ = 2;
        // Pin info opens only from a real tap: remember each press so a swipe or scroll that starts on
        // a pin or its name pill is not treated as a tap. See src/lib/mapPinTap.ts.
        const gestures = new WeakMap<HTMLElement, MapTapGesture>();
        let programmaticPinClick = false;
        const watchTap = (node: HTMLElement) => {
          node.addEventListener("pointerdown", (event) => {
            gestures.set(node, startMapTapGesture(event.clientX, event.clientY, window.scrollX, window.scrollY));
          });
          node.addEventListener("pointermove", (event) => {
            trackMapTapGesture(gestures.get(node) ?? null, event.clientX, event.clientY);
          });
          node.addEventListener("pointercancel", () => {
            const g = gestures.get(node);
            if (g) g.moved = true;
          });
        };
        const clickIsTap = (node: HTMLElement, event: MouseEvent) =>
          mapClickIsTap({
            isTrusted: event.isTrusted,
            detail: event.detail,
            gesture: gestures.get(node) ?? null,
            scrollX: window.scrollX,
            scrollY: window.scrollY,
            allowProgrammatic: programmaticPinClick,
          });
        const raisePin = (el: HTMLElement) => {
          pinZ = Math.min(pinZ + 1, MAP_PIN_Z_MAX);
          el.style.zIndex = String(pinZ);
        };
        /** MapLibre applies transform on this wrapper; our styles stay on the inner node. */
        const wrapMarker = (inner: HTMLElement) => {
          const wrap = document.createElement("div");
          wrap.className = "map-marker";
          // MapLibre may set tabindex=0 on this wrapper; keep it out of the tab order.
          // The labeled inner button (or non-interactive label) remains the only control.
          wrap.tabIndex = -1;
          wrap.appendChild(inner);
          return wrap;
        };
        // How much of the other places' name pills a card would hide, plus (weighted heavily) its own pin and name.
        const coverage = (node: HTMLElement) => {
          const targets: CoverTarget[] = [];
          for (const pill of Array.from(root.querySelectorAll(".map-place-pill"))) {
            targets.push({ rect: pill.getBoundingClientRect(), own: pill.getAttribute("aria-expanded") === "true" });
          }
          for (const pin of Array.from(root.querySelectorAll(".map-pin[aria-expanded='true']"))) {
            // The pin's tap box is 44px but the visible dot is about 20px: only the dot counts as "hidden".
            const box = pin.getBoundingClientRect();
            targets.push({ rect: { left: box.left + 12, right: box.right - 12, top: box.top + 12, bottom: box.bottom - 12 }, own: true });
          }
          return cardCoverage(node.getBoundingClientRect(), targets);
        };
        const keepPopupInFrame = (node: HTMLElement, popup?: import("maplibre-gl").Popup, allowPan = false) => {
          const frameEl = popupHost ?? root;
          const place = () => {
            node.style.translate = "none";
            const shift = popupShiftToFit(node.getBoundingClientRect(), frameEl.getBoundingClientRect(), 6);
            if (shift.dx || shift.dy) node.style.translate = `${shift.dx}px ${shift.dy}px`;
          };
          let panned = false;
          const apply = () => {
            if (cancelled || !node.isConnected) return;
            place();
            // A card must not hide a neighboring place's name. If it would, try the other sides of the pin
            // and keep the side that hides the least (the default side wins a tie). If every side still hides
            // something, slide the map so the card fits above its pin.
            if (!popup || !cardNeedsBetterSide(coverage(node))) return;
            const original = popup.options.anchor;
            let best: { anchor: typeof original; offset: number; score: number } = { anchor: original, offset: 24, score: coverage(node).score };
            // Try every side of the pin, and for each side step the card further from the pin (24, 48, 72px) so a card
            // beside the pin can clear the pin's own name pill as well as the neighbors' names.
            search: for (const anchor of ["bottom", "top", "right", "left"] as const) {
              for (const offset of [24, 48, 72]) {
                popup.options.anchor = anchor;
                popup.setOffset(offset);
                place();
                const score = coverage(node).score;
                if (score < best.score) best = { anchor, offset, score };
                if (score === 0) break search;
              }
            }
            popup.options.anchor = best.anchor;
            popup.setOffset(best.offset);
            place();
            // Never slide the map to make room for a card: panning pushed the pins out of the
            // frame and the name pills bunched together. The card is capped to the frame height
            // and scrolls inside instead, so the camera and pin spacing stay put.
          };
          apply();
          requestAnimationFrame(apply);
        };
        const historyByPlace = new Map<string, InHistoryEntry[]>();
        for (const mk of markers) {
          if (mk.inHistory && mk.inHistory.length > 0) historyByPlace.set(mk.name, mk.inHistory);
        }
        const makePopup = (
          title: string,
          note?: string,
          action?: { label: string; onClick: () => void },
          scenes?: MapPlaceScene[],
          showName = false,
        ) => {
          const inHistory = historyByPlace.get(title);
          // A visible pill already holds the name. Unlabeled pins put the name in the card instead.
          if (!mapPinHasPopupContent({ note, scenes, action, inHistory }) && !showName) return null;
          const popup = new maplibregl.Popup({
            offset: 24,
            className: "map-popup",
            maxWidth: inHistory && inHistory.length > 0 ? "270px" : "220px",
          });
          popup.on("open", () => {
            const node = popup.getElement();
            if (!node) return;
            node.style.setProperty("z-index", String(MAP_POPUP_Z_INDEX), "important");
            // Host popups on the map-frame layer, then nudge any overflow back inside the frame.
            if (popupHost && node.parentElement !== popupHost) popupHost.appendChild(node);
            keepPopupInFrame(node);
            // Selection (and so the open pin's own name) is marked after this handler, so judge overlaps a frame later.
            requestAnimationFrame(() => keepPopupInFrame(node, popup, true));
          });
          const box = document.createElement("div");
          if (showName) {
            const nameEl = document.createElement("p");
            nameEl.className = "map-popup-place";
            nameEl.textContent = title;
            box.appendChild(nameEl);
          }
          if (note) {
            const text = document.createElement("p");
            text.className = "map-popup-text";
            text.textContent = note;
            box.appendChild(text);
          }
          if (scenes && scenes.length > 0) {
            const heading = document.createElement("p");
            heading.className = "map-popup-heading";
            heading.textContent = "Scenes";
            box.appendChild(heading);
            const list = document.createElement("ul");
            list.className = "map-pin-popup-scenes";
            const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            list.setAttribute("data-testid", `map-pin-scenes-${slug}`);
            for (const scene of scenes) {
              const item = document.createElement("li");
              const link = document.createElement("a");
              link.href = `/scene/${encodeURIComponent(scene.id)}`;
              link.textContent = scene.title;
              item.appendChild(link);
              list.appendChild(item);
            }
            box.appendChild(list);
          }
          if (inHistory && inHistory.length > 0) {
            const histWrap = document.createElement("div");
            histWrap.className = "map-popup-history";
            histWrap.setAttribute("data-testid", "map-popup-in-history");
            const badge = document.createElement("p");
            badge.className = "map-popup-history-badge";
            badge.textContent = "In History";
            histWrap.appendChild(badge);
            for (const entry of inHistory.slice(0, 1)) {
              const hTitle = document.createElement("p");
              hTitle.className = "map-popup-history-title";
              hTitle.textContent = entry.title;
              histWrap.appendChild(hTitle);
              const hMeta = document.createElement("p");
              hMeta.className = "map-popup-history-meta";
              hMeta.textContent = `${entry.source} · ${entry.date}`;
              histWrap.appendChild(hMeta);
              const hSum = document.createElement("p");
              hSum.className = "map-popup-history-summary";
              hSum.textContent = entry.summary;
              histWrap.appendChild(hSum);
              const hLim = document.createElement("p");
              hLim.className = "map-popup-history-limits";
              hLim.textContent = `Limits: ${entry.limits}`;
              histWrap.appendChild(hLim);
            }
            box.appendChild(histWrap);
          }
          if (action) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "map-popup-action";
            btn.textContent = action.label;
            btn.addEventListener("click", (event) => {
              event.preventDefault();
              event.stopPropagation();
              action.onClick();
            });
            box.appendChild(btn);
          }
          return popup.setDOMContent(box);
        };
        const placeInfoByName: Record<string, PlaceInfo> = {};
        const placed: {
          name?: string;
          marker: import("maplibre-gl").Marker;
          labelMarker?: import("maplibre-gl").Marker;
          labelEl?: HTMLElement;
          el: HTMLElement;
          pill?: HTMLElement;
          lng: number;
          lat: number;
        }[] = [];
        const setLabelSelected = (lab: HTMLElement, pinEl: HTMLElement, pill: HTMLElement | undefined, selected: boolean) => {
          lab.dataset.selected = selected ? "1" : "";
          lab.classList.toggle("is-selected", selected);
          if (lab !== pinEl) lab.style.visibility = "visible";
          // A name revealed by a tap sits above the neighboring pins and names.
          const labelWrap = lab.parentElement;
          if (labelWrap && lab !== pinEl) labelWrap.style.zIndex = selected ? String(MAP_PIN_Z_MAX + 1) : "1";
          pinEl.setAttribute("aria-expanded", selected ? "true" : "false");
          pill?.setAttribute("aria-expanded", selected ? "true" : "false");
        };
        const selectPlaced = (marker: import("maplibre-gl").Marker | null) => {
          for (const item of placed) {
            const selected = Boolean(marker) && item.marker === marker;
            if (item.labelEl) setLabelSelected(item.labelEl, item.el, item.pill, selected);
            else item.el.setAttribute("aria-expanded", selected ? "true" : "false");
            if (!selected) {
              const other = item.marker.getPopup();
              if (other?.isOpen()) other.remove();
            }
          }
        };
        let openedMarker: { marker: { togglePopup: () => void; getPopup: () => { isOpen: () => boolean; addTo: (map: object) => void } | null }; pin: HTMLElement; el: HTMLElement; lng: number; lat: number } | undefined;
        const merged = mergeRegionsIntoPlaces(markers, regions ?? [], MAX_LABELED_MAP_POINTS);
        const unified: {
          name: string;
          lng: number;
          lat: number;
          kind?: "start" | "end" | "stop";
          note?: string;
          scenes?: MapPlaceScene[];
          inHistory?: InHistoryEntry[];
          action?: { label: string; onClick: () => void };
        }[] = [
          ...merged.places.map((place) => ({
            name: place.name,
            lng: place.lng,
            lat: place.lat,
            kind: place.kind,
            note: place.note,
            scenes: place.scenes,
            inHistory: place.inHistory,
            action: place.regionAction
              ? {
                  label: place.regionAction.label,
                  onClick: () => {
                    const region = place.regionAction!.region;
                    if (region.openMapId && onOpenRegion) {
                      onOpenRegion(region);
                      return;
                    }
                    m.easeTo({
                      center: [region.lng, region.lat],
                      zoom: region.zoom ?? Math.max(m.getZoom(), 8),
                      duration: 600,
                    });
                  },
                }
              : undefined,
          })),
          ...merged.leftoverRegions.map((region) => ({
            name: region.name,
            lng: region.lng,
            lat: region.lat,
            note: region.note,
            action: {
              label: region.openMapId ? "Open the close-up map" : "Zoom to this region",
              onClick: () => {
                if (region.openMapId && onOpenRegion) {
                  onOpenRegion(region);
                  return;
                }
                m.easeTo({
                  center: [region.lng, region.lat],
                  zoom: region.zoom ?? Math.max(m.getZoom(), 8),
                  duration: 600,
                });
              },
            },
          })),
        ];
        const applyBasemapAndMutes = () => {
          thinBasemapLabels(m, tight);
          muteBasemapDuplicates(m, basemapDuplicateNames(unified.map((item) => item.name)));
        };
        if (m.loaded()) applyBasemapAndMutes();
        else m.once("load", applyBasemapAndMutes);

        for (const p of unified) {
          const el = document.createElement("button");
          el.type = "button";
          el.className = `map-pin ${p.kind ?? ""}${crowded ? " is-compact" : ""}`;
          const aria = [
            p.note ? `${p.name}: ${p.note}` : p.name,
            p.action ? p.action.label : "",
          ].filter(Boolean).join(". ") + (p.action ? "." : "");
          el.setAttribute("aria-label", aria.trim());
          el.setAttribute("aria-expanded", "false");
          el.title = p.note ? `${p.name}: ${p.note}` : p.name;
          const pin = wrapMarker(el);
          pin.style.zIndex = "2";
          el.addEventListener("pointerdown", () => raisePin(pin));
          watchTap(el);
          // Runs before MapLibre's own click handling: drop clicks that are not a real tap on this pin.
          el.addEventListener(
            "click",
            (event) => {
              if (clickIsTap(el, event)) return;
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
            },
            true,
          );
          el.dataset.place = p.name;
          el.addEventListener("click", (event) => {
            if (!clickIsTap(el, event)) return;
            // Select (or switch to) this place; tapping the already selected pin keeps its details open.
            choosePlaceRef.current(p.name);
          });
          el.addEventListener("mouseenter", () => raisePin(pin));
          el.addEventListener("focus", () => raisePin(pin));
          // Every place gets a pill (map place standard), unless the map names its 2–3 focus pills
          // (Table of Nations); then other pins stay pin-only and their card shows the name.
          // Place pills stay visible on every map, all the time (focus-pill lists no longer hide names).
          const showPill = true;
          void pillPlaces;
          // Details render below the map, never in a popup covering the map.
          const popup = null as ReturnType<typeof makePopup>;
          placeInfoByName[p.name] = { name: p.name, note: p.note, scenes: p.scenes, inHistory: historyByPlace.get(p.name), action: p.action };
          const marker = new maplibregl.Marker({ element: pin })
            .setLngLat([p.lng, p.lat])
            .addTo(m);
          if (popup) marker.setPopup(popup);
          pin.tabIndex = -1;
          if (openPlace && !openedMarker && p.name === openPlace) {
            openedMarker = { marker: marker as unknown as NonNullable<typeof openedMarker>["marker"], pin, el, lng: p.lng, lat: p.lat };
          }
          if (showPill) {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.className = "map-place-pill";
          pill.setAttribute("aria-label", aria.trim());
          pill.setAttribute("aria-expanded", "false");
          pill.title = el.title;
          const lab = document.createElement("span");
          lab.className = "map-label";
          const denseNarrow = unified.length >= 8 && m.getContainer().clientWidth < 520;
          lab.textContent = p.action && !markers.some((place) => place.name === p.name)
            ? shortRegionLabel(p.name)
            : denseNarrow
              ? compactMapLabel(p.name)
              : shortMapLabel(p.name);
          if (denseNarrow) {
            pill.classList.add("is-compact");
            m.getContainer().classList.add("has-compact-pills");
          }
          lab.setAttribute("aria-hidden", "true");
          lab.style.visibility = "visible";
          pill.appendChild(lab);
          pill.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            // Only a real tap or key press on the pill opens or closes this pin's card. A swipe or
            // scroll that began on the pill does nothing.
            if (!clickIsTap(pill, event)) return;
            // Open the card directly. Forwarding a synthetic click to the pin does not work after a
            // real press, because MapLibre drops clicks that follow a press it did not see end on the map.
            // Select this place (or keep it selected); its details show below the map.
            choosePlaceRef.current(p.name);
          });
          pill.addEventListener("pointerdown", () => raisePin(pin));
          watchTap(pill);
          if (popup) {
            popup.on("open", () => selectPlaced(marker));
            popup.on("close", () => setLabelSelected(lab, el, pill, false));
          }
          const label = wrapMarker(pill);
          label.style.zIndex = "1";
          const labelMarker = new maplibregl.Marker({ element: label, anchor: "top", offset: [0, 10] }).setLngLat([p.lng, p.lat]).addTo(m);
          label.tabIndex = -1;
          placed.push({ name: p.name, marker, labelMarker, labelEl: lab, el, pill, lng: p.lng, lat: p.lat });
          } else {
            if (popup) {
              popup.on("open", () => selectPlaced(marker));
              popup.on("close", () => el.setAttribute("aria-expanded", "false"));
            }
            placed.push({ name: p.name, marker, el, lng: p.lng, lat: p.lat });
          }
        }

        // Area names: quiet colored lettering on the shading. Not tappable, below the pins and their names.
        const areaNames: { el: HTMLElement; lng: number; lat: number }[] = [];
        for (const area of areas ?? []) {
          if (!area.name) continue;
          const el = document.createElement("div");
          el.className = "map-area-label";
          el.textContent = area.name;
          el.style.color = area.color;
          el.setAttribute("aria-hidden", "true");
          el.style.pointerEvents = "none";
          const wrap = wrapMarker(el);
          wrap.style.zIndex = "0";
          wrap.style.pointerEvents = "none";
          const [lng, lat] = areaCenter(area);
          new maplibregl.Marker({ element: wrap, anchor: "center" }).setLngLat([lng, lat]).addTo(m);
          areaNames.push({ el, lng, lat });
        }

        // Nudge pins that land on top of each other, and place the shared bordered
        // pills so they do not cover pins, each other, or the map controls.
        // Leader lines: when a name pill has been moved away from its pin to avoid collisions,
        // a thin line ties the pill back to its exact pin dot so the two do not read as two places.
        const SVG_NS = "http://www.w3.org/2000/svg";
        const leaderSvg = document.createElementNS(SVG_NS, "svg");
        leaderSvg.classList.add("map-leader-lines");
        leaderSvg.setAttribute("aria-hidden", "true");
        leaderSvg.setAttribute("focusable", "false");
        // MapLibre's canvas container has no height of its own (markers are placed against the map
        // root), so the overlay lives on the map root, right after the canvas container: above the
        // basemap tiles, below the pins and pills (z-index 1-2) and the controls.
        const markerHost = m.getCanvasContainer();
        const mapRoot = m.getContainer();
        mapRoot.insertBefore(leaderSvg, markerHost.nextSibling);
        const leaderLines = new Map<HTMLElement, { halo: SVGLineElement; core: SVGLineElement }>();
        const setLine = (line: SVGLineElement, c: { x1: number; y1: number; x2: number; y2: number }) => {
          line.setAttribute("x1", String(c.x1));
          line.setAttribute("y1", String(c.y1));
          line.setAttribute("x2", String(c.x2));
          line.setAttribute("y2", String(c.y2));
        };
        const updateLeaders = () => {
          if (cancelled || !leaderSvg.isConnected) return;
          const host = mapRoot.getBoundingClientRect();
          leaderSvg.setAttribute("width", String(host.width));
          leaderSvg.setAttribute("height", String(host.height));
          const seen = new Set<HTMLElement>();
          for (const item of placed) {
            const lab = item.labelEl;
            if (!lab || !item.labelMarker || !item.pill) continue;
            const pillWrap = item.labelMarker.getElement();
            const hidden =
              !lab.isConnected ||
              !item.el.isConnected ||
              lab.style.visibility === "hidden" ||
              pillWrap.style.display === "none" ||
              getComputedStyle(lab).visibility === "hidden" ||
              lab.getClientRects().length === 0;
            const pinBox = item.el.getBoundingClientRect();
            const labBox = lab.getBoundingClientRect();
            const line = hidden
              ? null
              : labelConnector(
                  { x: pinBox.left + pinBox.width / 2 - host.left, y: pinBox.top + pinBox.height / 2 - host.top },
                  { left: labBox.left - host.left, top: labBox.top - host.top, right: labBox.right - host.left, bottom: labBox.bottom - host.top },
                );
            let entry = leaderLines.get(lab);
            if (!line) {
              if (entry) {
                entry.halo.remove();
                entry.core.remove();
                leaderLines.delete(lab);
              }
              continue;
            }
            seen.add(lab);
            if (!entry) {
              const halo = document.createElementNS(SVG_NS, "line");
              halo.classList.add("map-leader-halo");
              const core = document.createElementNS(SVG_NS, "line");
              core.classList.add("map-leader-core");
              leaderSvg.append(halo, core);
              entry = { halo, core };
              leaderLines.set(lab, entry);
            }
            setLine(entry.halo, line);
            setLine(entry.core, line);
            const isSel = Boolean(selectedRef.current) && item.name === selectedRef.current;
            entry.halo.classList.toggle("is-selected-leader", isSel);
            entry.core.classList.toggle("is-selected-leader", isSel);
            // Draw the selected place's gold leader line above every unselected line.
            if (isSel) leaderSvg.append(entry.halo, entry.core);
          }
          for (const [lab, entry] of leaderLines) {
            if (!seen.has(lab)) {
              entry.halo.remove();
              entry.core.remove();
              leaderLines.delete(lab);
            }
          }
          leaderSvg.setAttribute("data-count", String(leaderLines.size));
        };
        updateLeadersRef.current = updateLeaders;
        const declutter = () => {
          if (cancelled || placed.length === 0) return;
          const canvas = m.getCanvas();
          const frame = { width: canvas.clientWidth, height: canvas.clientHeight };
          const screen = placed.map((item) => m.project([item.lng, item.lat]));
          const pinOffsets = spreadPinsFully(screen.map((pt) => ({ x: pt.x, y: pt.y })), crowded ? CROWDED_PIN_SPACING : undefined);
          const finalPins = screen.map((pt, i) => ({ x: pt.x + pinOffsets[i][0], y: pt.y + pinOffsets[i][1] }));
          placed.forEach((item, i) => item.marker.setOffset(pinOffsets[i]));
          const areaRects = areaNames.map((item) => {
            const pt = m.project([item.lng, item.lat]);
            const w = item.el.offsetWidth || 70;
            const h = item.el.offsetHeight || 20;
            return { left: pt.x - w / 2, top: pt.y - h / 2, right: pt.x + w / 2, bottom: pt.y + h / 2 };
          });
          const reserved = [
            ...controlObstacles(m, canvas),
            ...areaRects,
            ...finalPins.map((pt) => ({
              left: pt.x - PIN_HIT_RADIUS,
              top: pt.y - PIN_HIT_RADIUS,
              right: pt.x + PIN_HIT_RADIUS,
              bottom: pt.y + PIN_HIT_RADIUS,
            })),
          ];
          const labelOffsets = placeLabels(
            finalPins,
            placed.map((item) =>
              item.labelEl && item.pill && !(densityRef.current && item.labelMarker?.getElement().style.display === "none")
                ? item.pill.classList.contains("is-compact")
                  ? { width: (item.labelEl.offsetWidth || 50) + 2, height: (item.labelEl.offsetHeight || 18) + 2 }
                  : { width: Math.max(item.labelEl.offsetWidth, item.pill.offsetWidth) || 60, height: Math.max(item.labelEl.offsetHeight, item.pill.offsetHeight) || 18 }
                : { width: 0, height: 0 },
            ),
            undefined,
            frame,
            reserved,
          );
          // Dense narrow (phone) maps: tidy edge columns instead of scattered, overlapping pills.
          const pillCount = placed.filter((item) => item.labelEl && item.pill).length;
          if (pillCount >= 8 && frame.width < 520) {
            const boxes = placed.map((item) =>
              item.labelEl && item.pill
                ? { width: (item.labelEl.offsetWidth || 50) + 2, height: (item.labelEl.offsetHeight || 18) + 2 }
                : { width: 0, height: 0 },
            );
            const cols = edgeColumnLabels(finalPins, boxes, frame, controlObstacles(m, canvas));
            if (cols) cols.forEach((c, i) => { if (c && placed[i].pill) labelOffsets[i] = c; });
          }
          // Keep every visible pill fully inside the map frame.
          placed.forEach((item, i) => {
            if (!item.labelEl || !item.labelMarker || !item.pill) return;
            const w = item.pill.classList.contains("is-compact") ? item.labelEl.offsetWidth || item.pill.offsetWidth : item.pill.offsetWidth || item.labelEl.offsetWidth;
            if (!w) return;
            const off = labelOffsets[i];
            if (!off) return;
            const half = w / 2;
            let dx = off[0];
            const cx = finalPins[i].x + dx;
            if (cx + half > frame.width - 3) dx = frame.width - 3 - half - finalPins[i].x;
            if (finalPins[i].x + dx - half < 3) dx = 3 + half - finalPins[i].x;
            let dy = off[1];
            if (item.pill.classList.contains("is-compact")) {
              // Compact pills: the marker is top-anchored, so keep the visible label inside the frame vertically.
              const pillH = item.pill.offsetHeight || 20;
              const labH = item.labelEl.offsetHeight || 18;
              const inset = Math.max(0, (pillH - labH) / 2);
              const top = finalPins[i].y + dy + inset;
              if (top + labH > frame.height - 3) dy -= top + labH - (frame.height - 3);
              if (finalPins[i].y + dy + inset < 3) dy = 3 - inset - finalPins[i].y;
            }
            labelOffsets[i] = [dx, dy];
          });
          // Option 4: keep the one visible spotlight pill fully inside the map frame.
          if (densityRef.current?.spotlight) {
            placed.forEach((item, i) => {
              if (!item.labelEl || !item.labelMarker || item.name !== densityRef.current?.spotlight) return;
              const w = item.pill?.offsetWidth || item.labelEl.offsetWidth;
              if (!w) return;
              const off = labelOffsets[i] ?? [0, PIN_HIT_RADIUS];
              const half = w / 2;
              let dx = off[0];
              const cx = finalPins[i].x + dx;
              if (cx + half > frame.width - 4) dx = frame.width - 4 - half - finalPins[i].x;
              if (finalPins[i].x + dx - half < 4) dx = 4 + half - finalPins[i].x;
              labelOffsets[i] = [dx, off[1]];
            });
          }
          placed.forEach((item, i) => {
            if (!item.labelEl || !item.labelMarker) return;
            const offset = labelOffsets[i];
            item.labelEl.style.visibility = "visible";
            item.labelMarker.setOffset(
              offset
                ? [pinOffsets[i][0] + offset[0], pinOffsets[i][1] + offset[1]]
                : [pinOffsets[i][0], pinOffsets[i][1] + PIN_HIT_RADIUS],
            );
          });
          // Re-clamp an open card after the camera or pins move, so edge pins stay inside the frame.
          for (const item of placed) {
            const open = item.marker.getPopup();
            const node = open?.isOpen() ? open.getElement() : null;
            if (node) keepPopupInFrame(node, open ?? undefined);
          }
          updateLeaders();
          // Record the visual stepping order from the pills' actual on-screen positions.
          const rootBox = mapRoot.getBoundingClientRect();
          const pillSpots: { name: string; x: number; y: number }[] = [];
          for (const item of placed) {
            if (!item.name || !item.labelEl || !item.pill || !item.labelMarker) continue;
            if (item.labelMarker.getElement().style.display === "none") continue;
            const r = item.labelEl.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue;
            pillSpots.push({ name: item.name, x: (r.left + r.right) / 2 - rootBox.left, y: (r.top + r.bottom) / 2 - rootBox.top });
          }
          if (pillSpots.length > 0) {
            const order = visualStepOrder(pillSpots, rootBox.width || frame.width);
            setVisualOrderRef.current((prev) => (prev.join("|") === order.join("|") ? prev : order));
          }
        };
        // Option 4: quiet micro-dots, layer highlight, and the tapped place's spotlight.
        const applyDensity = () => {
          const d = densityRef.current;
          if (cancelled || !d) return;
          const layer = d.layerPlaces ?? null;
          const spot = d.spotlight ?? null;
          for (const item of placed) {
            const name = item.name ?? "";
            const isSpot = Boolean(spot) && name === spot;
            const inLayer = !layer || layer.includes(name);
            item.el.classList.toggle("is-spotlight", isSpot);
            // "All" keeps every pin at full size (readable on load); a story-era chip quiets places outside it.
            item.el.classList.toggle("is-quiet", !isSpot && Boolean(layer) && !inLayer);
            item.el.classList.toggle("is-layer", !isSpot && Boolean(layer) && inLayer);
            item.el.dataset.density = isSpot ? "spotlight" : !layer || !inLayer ? "quiet" : "layer";
            item.el.setAttribute("aria-pressed", isSpot ? "true" : "false");
            if (item.pill && item.labelMarker) {
              const wrap = item.labelMarker.getElement();
              // Pills stay visible at all times; the selected place's pill is highlighted.
              wrap.style.display = "";
              item.pill.tabIndex = 0;
              item.pill.setAttribute("aria-hidden", "false");
              item.pill.classList.toggle("is-spotlight-pill", isSpot);
              if (item.labelEl) item.labelEl.classList.toggle("is-selected", isSpot);
            }
            item.marker.getElement().style.zIndex = isSpot ? String(MAP_PIN_Z_MAX + 2) : "2";
          }
          mapRoot.dataset.density = "on";
          mapRoot.dataset.spotlight = spot ?? "";
          declutter();
          // The newly shown spotlight pill may not have been laid out yet; place it again next frame.
          requestAnimationFrame(() => {
            if (!cancelled) declutter();
          });
        };
        applyDensityRef.current = applyDensity;
        setPlaceInfos({ ...placeInfoByName });
        // Highlight the selected place's pill and pin on every map (density maps also do it in applyDensity).
        highlightRef.current = () => {
          if (cancelled) return;
          const spot = selectedRef.current;
          for (const item of placed) {
            const isSel = Boolean(spot) && item.name === spot;
            if (item.pill) {
              item.pill.classList.toggle("is-spotlight-pill", isSel);
              item.pill.setAttribute("aria-expanded", isSel ? "true" : "false");
              item.labelEl?.classList.toggle("is-selected", isSel);
            }
            item.el.setAttribute("aria-expanded", isSel ? "true" : "false");
            if (!densityRef.current) item.el.classList.toggle("is-spotlight", isSel);
          }
          updateLeadersRef.current?.();
        };
        highlightRef.current();
        // Filter chip changed: fit the places that chip shows (or return to the opening framing for "All").
        fitLayerRef.current = () => {
          pendingLayerFitRef.current = false;
          if (cancelled) return;
          const plan = layerFitPlan({
            places: markers,
            layerPlaces: densityRef.current?.layerPlaces ?? null,
            size: { width: root.clientWidth, height: root.clientHeight },
            basePadding: widePadding(),
            baseMaxZoom: tight ? MAP_TIGHT_MAX_ZOOM : overviewMaxZoom(),
          });
          if (plan.kind === "none") return;
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const duration = reduce ? 0 : 650;
          if (plan.kind === "all") {
            if (points.length < 1) return;
            const bounds = points.reduce(
              (b, p) => b.extend(p),
              new maplibregl.LngLatBounds(points[0], points[0]),
            );
            m.fitBounds(bounds, {
              padding,
              duration,
              maxZoom: tight ? (points.length > 1 ? MAP_TIGHT_MAX_ZOOM : Math.max(zoom ?? 0, 10)) : zoom ?? 7.5,
            });
            return;
          }
          const bounds = plan.points.reduce(
            (b, p) => b.extend(p),
            new maplibregl.LngLatBounds(plan.points[0], plan.points[0]),
          );
          m.fitBounds(bounds, { padding: plan.padding, duration, maxZoom: plan.maxZoom });
        };
        m.on("click", (event) => {
          const target = event.originalEvent?.target as HTMLElement | null;
          if (target?.closest?.(".map-pin, .map-place-pill")) return;
          // Tapping empty map canvas leaves the details open; the card's × closes them.
        });
        m.on("moveend", declutter);
        m.on("resize", declutter);
        m.on("load", declutter);
        // Pins and pills move every frame while panning or zooming; keep the leaders glued to them.
        m.on("render", updateLeaders);
        window.setTimeout(declutter, 0);
        window.setTimeout(() => applyDensityRef.current?.(), 0);
        // A chip tapped while the map was still loading is fitted once the map exists.
        if (pendingLayerFitRef.current) fitLayerRef.current();
        if (openedMarker) {
          const focus = openedMarker;
          raisePin(focus.pin);
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const openPopup = () => {
            // Clicking the pin uses the same MapLibre handler as a user tap, which is more
            // reliable here than togglePopup before the worker finishes loading.
            programmaticPinClick = true;
            try {
              focus.el.click();
            } finally {
              programmaticPinClick = false;
            }
            const popup = focus.marker.getPopup();
            if (popup && !popup.isOpen()) popup.addTo(m);
          };
          const reveal = () => {
            m.resize();
            if (frame && frame.length >= 2) {
              // Show the place among its neighbors (never a close-up of open water), then open its card.
              const b = [...frame, [focus.lng, focus.lat] as [number, number]].reduce(
                (acc, p) => acc.extend(p),
                new maplibregl.LngLatBounds([focus.lng, focus.lat], [focus.lng, focus.lat]),
              );
              m.fitBounds(b, { padding, duration: reduce ? 0 : 600, maxZoom: tight ? MAP_TIGHT_MAX_ZOOM : zoom ?? 9 });
              openPopup();
              window.setTimeout(openPopup, reduce ? 0 : 700);
              return;
            }
            m.easeTo({
              center: [focus.lng, focus.lat],
              zoom: tight ? Math.max(zoom ?? 0, MAP_PLACE_FOCUS_ZOOM) : Math.max(zoom ?? m.getZoom(), 7),
              duration: reduce ? 0 : 600,
              padding,
              essential: true,
            });
            openPopup();
            window.setTimeout(openPopup, reduce ? 0 : 700);
          };
          const start = () => {
            if (m.loaded()) reveal();
            else m.once("load", reveal);
          };
          start();
          // If the style or worker is slow, 'load' may not fire in time; still open the pin.
          window.setTimeout(() => {
            if (!focus.marker.getPopup()?.isOpen()) reveal();
          }, 1200);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      popupHost?.replaceChildren();
      applyDensityRef.current = null;
      fitLayerRef.current = null;
      wideRefitRef.current = null;
      instance?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) return <>{fallback}</>;
  const info = selectedName ? placeInfos[selectedName] : undefined;
  return (
    <div className="map-with-detail" data-selected={selectedName ?? ""}>
      <div className="map-frame" style={{ height }} aria-label={label} role="region">
        <div ref={container} className="map-canvas" />
        <div ref={popupLayer} className="map-popup-layer" />
      </div>
      <MapPlaceDetail
        info={info ?? null}
        selectedName={selectedName}
        onClose={() => choosePlaceRef.current(null)}
        nav={
          navPlaces.length > 1
            ? {
                index: selectedName ? navPlaces.indexOf(selectedName) : -1,
                total: navPlaces.length,
                onPrev: () => stepPlace(-1),
                onNext: () => stepPlace(1),
              }
            : null
        }
      />
    </div>
  );
}

/** Detail card docked directly below the map picture (never over it). */
function MapPlaceDetail({
  info,
  selectedName,
  onClose,
  nav,
}: {
  info: PlaceInfo | null;
  selectedName: string | null;
  onClose: () => void;
  nav: { index: number; total: number; onPrev: () => void; onNext: () => void } | null;
}) {
  const navRow = nav ? (
    <div className="map-place-detail-nav" data-testid="map-place-detail-nav">
      <button type="button" className="map-place-detail-step" onClick={nav.onPrev} aria-label="Previous place" data-testid="map-place-prev">
        <span aria-hidden="true">←</span> Prev
      </button>
      <span className="map-place-detail-count" data-testid="map-place-count" aria-live="polite">
        {nav.index >= 0 ? nav.index + 1 : "–"} / {nav.total}
      </span>
      <button type="button" className="map-place-detail-step" onClick={nav.onNext} aria-label="Next place" data-testid="map-place-next">
        Next <span aria-hidden="true">→</span>
      </button>
    </div>
  ) : null;
  if (!selectedName || !info) {
    return (
      <div className="map-place-detail is-empty" data-testid="map-place-detail" data-place="" aria-live="polite">
        {navRow}
        <p className="map-place-detail-prompt">Tap any place pill or pin on the map to see its details here.</p>
      </div>
    );
  }
  const history = info.inHistory?.[0];
  return (
    <div
      className="map-place-detail map-spotlight-strip"
      data-testid="map-place-detail"
      data-place={info.name}
      role="region"
      aria-label={`${info.name} details`}
      aria-live="polite"
    >
      {/* v6: Prev / Next sit at the top of the card, right under the fixed-height map, so they never move between stops. */}
      {navRow}
      <div className="map-place-detail-body">
      <span className="map-spotlight-dot" aria-hidden="true" />
      <div className="map-spotlight-text">
        <strong className="map-spotlight-name">{info.name}</strong>
        {info.note ? <span className="map-spotlight-note">{info.note}</span> : null}
        {info.scenes && info.scenes.length > 0 ? (
          <span className="map-place-detail-scenes">
            {info.scenes.slice(0, 1).map((scene) => (
              <Link key={scene.id} href={`/scene/${scene.id}`} className="map-spotlight-link" data-testid="map-place-detail-scene-link">
                {(() => {
                  const text = "Read " + scene.title;
                  const cut = text.lastIndexOf(" ");
                  return (
                    <>
                      {text.slice(0, cut + 1)}
                      <span className="map-place-detail-link-tail">
                        {text.slice(cut + 1)}{"\u00A0\u2192"}
                      </span>
                    </>
                  );
                })()}
              </Link>
            ))}
          </span>
        ) : null}
        {history ? (
          <span className="map-place-detail-history" data-testid="map-place-detail-in-history">
            <span className="map-popup-history-badge">In History</span> {history.title} · {history.source} · {history.date}
          </span>
        ) : null}
        {info.action ? (
          <button type="button" className="map-popup-action" onClick={() => info.action?.onClick()}>
            {info.action.label}
          </button>
        ) : null}
      </div>
      <button type="button" className="map-spotlight-close" onClick={onClose} aria-label={`Close ${info.name} details`} data-testid="map-place-detail-close">
        <span aria-hidden="true">×</span>
      </button>
      </div>
    </div>
  );
}

