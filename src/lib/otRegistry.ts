/**
 * Full registry of the Old Testament books built after Genesis (Exodus through 1 Kings).
 * Domain-specific consumers import the narrower sub-registries (otMetaRegistry, otCardsRegistry,
 * otContentRegistry, otBsbRegistry, otScriptsRegistry) so client bundles never pull BSB text or
 * narration scripts just to read book metadata or cards.
 */
import { OT_META_REGISTRY_ALL } from "@/lib/otMetaRegistry";
import { OT_CARDS_REGISTRY_ALL } from "@/lib/otCardsRegistry";
import { OT_CONTENT_REGISTRY_ALL } from "@/lib/otContentRegistry";
import { OT_BSB_REGISTRY_ALL } from "@/lib/otBsbRegistry";
import { OT_SCRIPTS_REGISTRY_ALL } from "@/lib/otScriptsRegistry";

export interface OtRegistryEntry {
  slug: string;
  index: unknown;
  cast: unknown;
  cards: unknown;
  bsb: unknown;
  scenes: unknown;
  maps: unknown;
  scripts: unknown;
}

const cardsBySlug = new Map(OT_CARDS_REGISTRY_ALL.map((e) => [e.slug, e.cards]));
const contentBySlug = new Map(OT_CONTENT_REGISTRY_ALL.map((e) => [e.slug, e]));
const bsbBySlug = new Map(OT_BSB_REGISTRY_ALL.map((e) => [e.slug, e.bsb]));
const scriptsBySlug = new Map(OT_SCRIPTS_REGISTRY_ALL.map((e) => [e.slug, e.scripts]));

const ALL: OtRegistryEntry[] = OT_META_REGISTRY_ALL.map((meta) => {
  const content = contentBySlug.get(meta.slug)!;
  return {
    slug: meta.slug,
    index: meta.index,
    cast: meta.cast,
    cards: cardsBySlug.get(meta.slug)!,
    bsb: bsbBySlug.get(meta.slug)!,
    scenes: content.scenes,
    maps: content.maps,
    scripts: scriptsBySlug.get(meta.slug)!,
  };
});

/** Registered OT books whose index sets "enabled": true. */
export const OT_REGISTRY: OtRegistryEntry[] = ALL.filter((b) => (b.index as { enabled?: boolean }).enabled === true);

/** Every registered slug, enabled or not (for tests). */
export const OT_REGISTRY_ALL: OtRegistryEntry[] = ALL;
