import { versesForTranslation, type PdTranslationId } from "@/lib/scripture/pdGenesis";
import type { TranslationId } from "@/lib/appSettings";
import { parseVotdRef, verseFromPool, type BundledVerse } from "@/lib/votdCore";

export * from "@/lib/votdCore";

export function bundledVerseText(
  ref: string,
  translationId: Exclude<TranslationId, "esv">,
): BundledVerse | undefined {
  if (translationId === "bsb") {
    const fromPool = verseFromPool(ref);
    if (fromPool) {
      return { ref: fromPool.ref, text: fromPool.text, translationId: "bsb" };
    }
  }
  const verses = versesForTranslation(translationId, ref);
  if (!verses?.length) return undefined;
  return {
    ref,
    text: verses.map((verse) => verse.text).join(" "),
    translationId,
  };
}

