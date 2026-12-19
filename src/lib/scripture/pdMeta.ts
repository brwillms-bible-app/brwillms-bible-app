import type { TranslationId } from "@/lib/appSettings";

export type PdTranslationId = "kjv" | "web" | "asv";

export function isPdTranslationId(id: string): id is PdTranslationId {
  return id === "kjv" || id === "web" || id === "asv";
}

export const PD_NAMES: Record<PdTranslationId, string> = {
  kjv: "King James Version (KJV)",
  web: "World English Bible (WEB)",
  asv: "American Standard Version (ASV)",
};

export const PD_ATTRIBUTIONS: Record<PdTranslationId, string> = {
  kjv: "King James Version (KJV, 1769). Public domain.",
  web: "World English Bible (WEB). Public domain.",
  asv: "American Standard Version (ASV, 1901). Public domain.",
};

export function isBundledTranslationId(id: TranslationId): id is "bsb" | PdTranslationId {
  return id === "bsb" || isPdTranslationId(id);
}
