import { detectCrisis, normalizeInput, type CrisisResult } from "./crisis";
import { FEELING_STATES, type FeelingState } from "./states";

export interface FeelingMatch {
  state: FeelingState;
  score: number;
}

export type FeelingResponse =
  | { kind: "empty" }
  | { kind: "crisis"; crisis: CrisisResult }
  | { kind: "matches"; matches: FeelingMatch[] }
  | { kind: "none"; suggestions: FeelingState[] };

const STOP = new Set([
  "i", "im", "i'm", "am", "a", "an", "the", "and", "or", "to", "of", "my", "me", "is", "it", "so", "very", "really",
  "feel", "feeling", "feels", "felt", "today", "just", "been", "be", "have", "has", "about", "with", "in", "on",
  "that", "this", "for", "at", "but", "was", "are", "what", "whats", "some", "bit", "little", "kind",
]);

function tokens(text: string): string[] {
  return normalizeInput(text).split(" ").filter((t) => t && !STOP.has(t));
}

function stem(word: string): string {
  return word.replace(/(ing|ed|ness|ly|s)$/, "");
}

/** Score how well one state matches the normalized input. */
export function scoreState(state: FeelingState, normalized: string): number {
  if (!normalized) return 0;
  const padded = " " + normalized + " ";
  let score = 0;
  const label = normalizeInput(state.label);
  if (padded.includes(" " + label + " ")) score += 6;
  for (const kw of state.keywords) {
    const k = normalizeInput(kw);
    if (!k) continue;
    if (padded.includes(" " + k + " ")) score += k.includes(" ") ? 5 : 4;
  }
  const inputTokens = new Set(tokens(normalized).map(stem));
  const stateTokens = new Set([...tokens(state.label), ...state.keywords.flatMap(tokens)].map(stem));
  for (const t of inputTokens) {
    if (t.length >= 3 && stateTokens.has(t)) score += 1;
  }
  return score;
}

export function matchFeelingStates(raw: string, limit = 3): FeelingMatch[] {
  const normalized = normalizeInput(raw);
  return FEELING_STATES.map((state) => ({ state, score: scoreState(state, normalized) }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Gentle suggestions when nothing matches; honest, not cheerful. */

export function fallbackSuggestions(): FeelingState[] {
  const ids = ["discouraged", "anxious", "lonely", "waiting", "guidance", "hope"];
  return ids.map((id) => FEELING_STATES.find((s) => s.id === id)).filter((s): s is FeelingState => Boolean(s));
}

/**
 * The single entry point for free text. The crisis detector ALWAYS runs first; a crisis
 * input never reaches feeling matching, so it can never return a cheerful card.
 */
export function respondToFeelingInput(raw: string): FeelingResponse {
  const normalized = normalizeInput(raw);
  if (!normalized) return { kind: "empty" };
  const crisis = detectCrisis(raw);
  if (crisis.crisis) return { kind: "crisis", crisis };
  const matches = matchFeelingStates(raw);
  if (matches.length > 0) return { kind: "matches", matches };
  return { kind: "none", suggestions: fallbackSuggestions() };
}

export function feelingStateById(id: string | null | undefined): FeelingState | undefined {
  return id ? FEELING_STATES.find((s) => s.id === id) : undefined;
}
