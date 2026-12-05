/** Build a spoken map-legend script from existing title, journey, key, and place-note text. */

export interface MapLegendJourney {
  title: string;
  context?: string;
  stops?: string[];
}

export interface MapLegendKey {
  label: string;
  detail?: string;
}

export interface MapLegendPlace {
  name: string;
  note?: string;
}

export interface MapLegendSpeechInput {
  title?: string;
  context?: string;
  journeys?: MapLegendJourney[];
  keys?: MapLegendKey[];
  places?: MapLegendPlace[];
  /** When set, this place is spoken first among the place notes. */
  focusPlace?: string;
}

function sentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return /[.!?]"?$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** Join existing sentences with single spaces, skipping blanks. */
function joinSpeech(parts: Array<string | undefined>): string {
  return parts
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A natural spoken explanation of a map, using only the supplied existing text
 * plus short connective phrases such as "The route goes".
 */
export function buildMapLegendSpeech(input: MapLegendSpeechInput): string {
  const parts: string[] = [];
  if (input.title) parts.push(sentence(input.title));
  if (input.context) parts.push(sentence(input.context));

  for (const journey of input.journeys ?? []) {
    const bits: string[] = [];
    if (journey.title) bits.push(sentence(journey.title));
    const stops = (journey.stops ?? []).map((stop) => stop.trim()).filter(Boolean);
    if (stops.length > 0) {
      bits.push(sentence(`The route goes ${stops.join(" to ")}`));
    }
    if (journey.context) bits.push(sentence(journey.context));
    const spoken = joinSpeech(bits);
    if (spoken) parts.push(spoken);
  }

  for (const key of input.keys ?? []) {
    const spoken = joinSpeech([sentence(key.label), key.detail ? sentence(key.detail) : ""]);
    if (spoken) parts.push(spoken);
  }

  const places = [...(input.places ?? [])].filter((place) => place.name);
  if (input.focusPlace) {
    places.sort((a, b) => {
      const aFocus = a.name === input.focusPlace ? 0 : 1;
      const bFocus = b.name === input.focusPlace ? 0 : 1;
      return aFocus - bFocus;
    });
  }
  for (const place of places) {
    if (!place.note) continue;
    parts.push(joinSpeech([`${place.name}.`, sentence(place.note)]));
  }

  return joinSpeech(parts);
}

export function mapLegendSpeechSupported(): boolean {
  return typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined";
}

/** Prefer a local English voice; fall back to any English voice. */
export function pickEnglishVoice(voices: Array<{ lang: string; name: string; localService?: boolean }>): (typeof voices)[number] | undefined {
  const english = voices.filter((voice) => /^en\b/i.test(voice.lang));
  return (
    english.find((voice) => voice.localService && /en-US/i.test(voice.lang)) ??
    english.find((voice) => voice.localService) ??
    english.find((voice) => /en-US/i.test(voice.lang)) ??
    english[0]
  );
}
