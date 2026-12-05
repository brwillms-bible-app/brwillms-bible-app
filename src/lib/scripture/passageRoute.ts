import "server-only";
import { validatePassageRequest } from "@/lib/bible/reference";
import { jsonNoStore } from "@/lib/esv/responses";
import { getActiveProvider, getProvider, providerInfo } from "./registry";
import { isProviderError } from "./types";
import { isPdTranslationId, PD_ATTRIBUTIONS, PD_NAMES, pdVersesForParsedPassage } from "./pdGenesis";

/**
 * GET /api/passage?ref=Genesis+12:1-9&translation=bsb
 * One server-side proxy for every provider. Every request is validated against the Crossway
 * limits (<500 verses AND < half a book) regardless of provider, and every response is no-store.
 * `translation` selects bsb, esv, or a bundled public-domain text (kjv, web, asv) for Genesis 1–50 and John 1–21.
 * ESV text is fetched live and is never cached or stored.
 */
export async function handlePassageRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const ref = url.searchParams.get("ref") ?? "";
  const translation = (url.searchParams.get("translation") ?? "").trim().toLowerCase();
  const v = validatePassageRequest(ref);
  if (!v.ok) return jsonNoStore({ error: "invalid_reference", message: v.error }, 400);

  if (isPdTranslationId(translation)) {
    const verses = pdVersesForParsedPassage(translation, v.passage);
    const info = {
      id: translation,
      name: PD_NAMES[translation],
      attribution: PD_ATTRIBUTIONS[translation],
    };
    if (!verses) {
      return jsonNoStore({
        provider: info,
        reference: v.passage.display,
        stub: true,
        verses: [],
        audio: { url: null, comingSoon: true },
        verseCount: v.passage.verseCount,
        message: "Only Genesis 1–50 and John are available for this translation.",
      });
    }
    return jsonNoStore({
      provider: info,
      reference: v.passage.display,
      stub: false,
      verses: verses.map((verse) => ({ number: verse.verse, text: verse.text })),
      audio: { url: null, comingSoon: true },
      verseCount: v.passage.verseCount,
    });
  }

  const provider =
    translation === "esv" || translation === "bsb"
      ? (getProvider(translation) ?? getActiveProvider())
      : getActiveProvider();
  const info = providerInfo(provider);
  const result = await provider.getPassage(v.passage);
  if (isProviderError(result)) {
    return jsonNoStore({ error: result.error, message: result.message, provider: info }, result.status);
  }
  return jsonNoStore({ provider: info, verseCount: v.passage.verseCount, ...result });
}
