import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * Shared Emmaus Biblical Pronunciation Dictionary (data/elevenlabs-biblical-pronunciation.pls).
 * Returns the ElevenLabs pronunciation_dictionary_locators for a TTS request, or undefined
 * while the dictionary has not been uploaded yet (ids empty), so request bodies stay unchanged.
 * Ids come from ELEVENLABS_PRONUNCIATION_DICTIONARY_ID / ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID,
 * otherwise from data/elevenlabs-pronunciation-dictionary.json (written by the upload helper).
 */
export interface PronunciationDictionaryLocator {
  pronunciation_dictionary_id: string;
  version_id?: string;
}

const CONFIG_RELATIVE = path.join("data", "elevenlabs-pronunciation-dictionary.json");

function readConfig(): { pronunciation_dictionary_id?: string; version_id?: string } {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), CONFIG_RELATIVE), "utf8"));
  } catch {
    return {};
  }
}

export function pronunciationDictionaryLocators(): PronunciationDictionaryLocator[] | undefined {
  const envId = (process.env.ELEVENLABS_PRONUNCIATION_DICTIONARY_ID ?? "").trim();
  const envVersion = (process.env.ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID ?? "").trim();
  const cfg = envId ? {} : readConfig();
  const id = envId || (cfg.pronunciation_dictionary_id ?? "").trim();
  if (!id) return undefined;
  const version = envId ? envVersion : (cfg.version_id ?? "").trim();
  return [version ? { pronunciation_dictionary_id: id, version_id: version } : { pronunciation_dictionary_id: id }];
}

/** TTS request body: { text, model_id } plus the dictionary locators once the dictionary is uploaded. */
export function ttsRequestBody(text: string, modelId: string): Record<string, unknown> {
  const body: Record<string, unknown> = { text, model_id: modelId };
  const locators = pronunciationDictionaryLocators();
  if (locators) body.pronunciation_dictionary_locators = locators;
  return body;
}
