import scenesData from "@/data/scenes.json";
import booksData from "@/data/books.json";
import mapsData from "@/data/maps.json";
import objectivesData from "@/data/objectives.json";
import { OT_CONTENT_REGISTRY as OT_REGISTRY } from "@/lib/otContentRegistry";

/** A scene links OUR artwork + timing to a verse REFERENCE. It never contains Scripture text. */
export interface Scene {
  id: string;
  book: string;
  title: string;
  passage: string;
  image?: string;
  duration: number;
  mapId?: string;
  /** Key into objectives.json */
  objectiveId?: string;
  /** Key into maps.json "routes" */
  mapRoute?: string;
  /** Visual key: clay | night | eden | gospels */
  palette?: string;
  /** Non-painted scene visual shown under the player: Genesis 5 family tree or Genesis 10 map. */
  visual?: "family-tree" | "nations-map";
}

export interface Objective {
  title: string;
  text: string;
}

export interface RouteStop {
  name: string;
  lng: number;
  lat: number;
  kind: "start" | "end" | "stop";
  /** Short note shown in the pin popup, in the same form as map place notes. */
  note?: string;
}

export interface MapRoute {
  title: string;
  context: string;
  stops: RouteStop[];
  /** [lng, lat] points for the drawn line */
  path: [number, number][];
  /** Overview maps this journey line should appear on. If omitted, show on every overview map. */
  overviewMapIds?: string[];
}

export interface BookIntro {
  testament: string;
  author: string;
  written: string;
  focus: string;
  objectives: string[];
  color: string;
  /** Book-level visual key, e.g. gospels for Luke and John. */
  palette?: string;
}

export interface MapPlace {
  name: string;
  lng: number;
  lat: number;
  /** Optional short note for the pin, e.g. "Boats came from here (John 6:23)". */
  note?: string;
  /** Position on the offline SVG fallback (0-100 grid). */
  x: number;
  y: number;
}

export interface MapRegion {
  id: string;
  name: string;
  lng: number;
  lat: number;
  /** Short note shown in the region popup, in the same form as place notes. */
  note?: string;
  /** Optional close-up map to open from this region, e.g. "canaan". */
  openMapId?: string;
  zoom?: number;
}

export interface MapInfo {
  title: string;
  context: string;
  center: [number, number];
  zoom: number;
  /** 2-3 place names labeled on book overviews and as a scene fallback. */
  focusPlaces?: string[];
  places: MapPlace[];
  regions?: MapRegion[];
}

type OtMapsFile = { maps?: Record<string, MapInfo>; routes?: Record<string, MapRoute> };

export const scenes = [
  ...(scenesData.scenes as Scene[]),
  ...OT_REGISTRY.flatMap((b) => (b.scenes as { scenes: Scene[] }).scenes),
] as Scene[];
export const bookIntros: Record<string, BookIntro> = booksData.books;
export const maps = Object.assign(
  {},
  mapsData.maps as unknown as Record<string, MapInfo>,
  ...OT_REGISTRY.map((b) => (b.maps as OtMapsFile).maps ?? {}),
) as Record<string, MapInfo>;
export const routes = Object.assign(
  {},
  mapsData.routes as unknown as Record<string, MapRoute>,
  ...OT_REGISTRY.map((b) => (b.maps as OtMapsFile).routes ?? {}),
) as Record<string, MapRoute>;
export const objectives = objectivesData.objectives as Record<string, Objective>;

export function getScene(id: string): Scene | undefined {
  return scenes.find((s) => s.id === id);
}

export function scenesByBook(): { book: string; scenes: Scene[] }[] {
  const order: string[] = [];
  const groups = new Map<string, Scene[]>();
  for (const s of scenes) {
    if (!groups.has(s.book)) {
      groups.set(s.book, []);
      order.push(s.book);
    }
    groups.get(s.book)!.push(s);
  }
  return order.map((book) => ({ book, scenes: groups.get(book)! }));
}
