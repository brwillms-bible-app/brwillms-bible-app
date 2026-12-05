import "server-only";
import { validatePassageRequest } from "@/lib/bible/reference";
import { jsonNoStore } from "@/lib/esv/responses";
import { findAudioEntry, type TtsSegmentsEntry } from "./audioMap";
import { timingsFromFrameCounts, type SegmentTiming } from "./sync";
import type { SpeechSegment } from "./segments";

const BSB_CACHE = "public, max-age=3600, s-maxage=86400";

export interface SpeechManifest {
  reference: string;
  passage: string;
  segments: SpeechSegment[];
  timings?: SegmentTiming[];
  timingSource: "measured" | "none";
}

function manifestFor(entry: TtsSegmentsEntry, reference: string): SpeechManifest {
  const measured = entry.measuredTimings;
  if (measured?.frames?.length === entry.segments.length) {
    return {
      reference,
      passage: entry.passage,
      segments: entry.segments,
      timings: timingsFromFrameCounts(measured.frames, measured.sampleRate ?? 44100),
      timingSource: "measured",
    };
  }
  return {
    reference,
    passage: entry.passage,
    segments: entry.segments,
    timingSource: "none",
  };
}

/**
 * GET /api/speech/manifest?ref=Genesis+12:1-9
 * Returns BSB segment text and any baked-in frame timings. This handler must never
 * call ElevenLabs or read ELEVENLABS_API_KEY — a parallel Play-audio request would
 * otherwise double-bill credits, and serverless has no shared memory with /api/speech.
 */
export async function handleSpeechManifestRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const ref = url.searchParams.get("ref") ?? "";
  const translation = (url.searchParams.get("translation") ?? "bsb").trim().toLowerCase();
  if (translation && translation !== "bsb") {
    return jsonNoStore(
      {
        error: "unsupported_translation",
        message:
          "This route only serves BSB speech manifests. ESV text and audio must be streamed live through the ESV proxy and must never be cached.",
      },
      400,
    );
  }
  if (url.searchParams.has("text")) {
    return jsonNoStore({ error: "invalid_request", message: "Send a verse reference in `ref`, not raw text." }, 400);
  }

  const validated = validatePassageRequest(ref);
  if (!validated.ok) return jsonNoStore({ error: "invalid_reference", message: validated.error }, 400);

  const found = findAudioEntry(ref);
  if (!found || found.entry.kind !== "tts-segments") {
    return jsonNoStore(
      { error: "unknown_reference", message: `No segmented speech is mapped for ${validated.passage.display}.` },
      404,
    );
  }

  const body = manifestFor(found.entry, found.mapped.display);
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": BSB_CACHE,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
