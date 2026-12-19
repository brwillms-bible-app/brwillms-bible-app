import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
const existsSyncReal = fs.existsSync.bind(fs);
import path from "node:path";
import { handleJourneySpeechRequest, journeyTextLength } from "@/lib/speech/speechRoute";
import { routes } from "@/lib/content";
import { MAX_TTS_CHARS } from "@/lib/speech/audioMap";

const SECRET = "sk_test_ELEVENLABS_SERVER_KEY_DO_NOT_LEAK";

function withoutSavedJourneyFile() {
  vi.spyOn(fs, "existsSync").mockImplementation((target) => {
    const path = String(target);
    if (
      path.includes("journey-haran-to-shechem.m4a") ||
      path.includes("genesis-12-1-9.m4a") ||
      path.includes("/map-") && path.endsWith(".m4a")
    )
      return false;
    return existsSyncReal(target);
  });
}

const VOICE_NARRATOR = "voice_NARRATOR_PLACEHOLDER";
const DEFAULT_ROGER = "CwhRBWXzGAHq8TQ4Fs17";
const root = path.resolve(__dirname, "..");
const JOURNEY_TEXT = routes["haran-to-shechem"].context.trim();

const req = (extra: Record<string, string> = {}, route = "haran-to-shechem") => {
  const u = new URL("http://x/api/speech/journey");
  if (route) u.searchParams.set("route", route);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  return new Request(u);
};

async function dump(res: Response) {
  return JSON.stringify([...res.headers.entries()]) + (await res.clone().text());
}


afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("/api/speech/journey", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reads the authored Haran-to-Canaan description from maps.json and stays under the TTS cap", () => {
    expect(JOURNEY_TEXT).toMatch(/Abram leaves Haran in the north and travels roughly 400 miles/);
    expect(journeyTextLength("haran-to-shechem")).toBe(JOURNEY_TEXT.length);
    expect(JOURNEY_TEXT.length).toBeGreaterThan(40);
    expect(JOURNEY_TEXT.length).toBeLessThanOrEqual(MAX_TTS_CHARS);
  });

  it("returns 501 without an API key and never calls ElevenLabs", async () => {
    withoutSavedJourneyFile();
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await handleJourneySpeechRequest(req());
    expect(res.status).toBe(501);
    expect((await res.json()).error).toBe("not_configured");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects raw text, missing ids, and unknown routes before any upstream call", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", SECRET);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const raw = await handleJourneySpeechRequest(req({ text: "hello there" }));
    expect(raw.status).toBe(400);
    expect((await raw.json()).error).toBe("invalid_request");
    const missing = await handleJourneySpeechRequest(req({}, ""));
    expect(missing.status).toBe(400);
    const unknown = await handleJourneySpeechRequest(req({}, "not-a-real-route"));
    expect(unknown.status).toBe(404);
    expect((await unknown.json()).error).toBe("unknown_reference");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("synthesizes the server-side journey text with the narrator (Roger) voice", async () => {
    withoutSavedJourneyFile();
    vi.stubEnv("ELEVENLABS_API_KEY", SECRET);
    vi.stubEnv("ELEVENLABS_VOICE_NARRATOR", "");
    const mpeg = new Uint8Array([0xff, 0xfb, 9]);
    const fetchSpy = vi.fn(async (url: string, init?: RequestInit) => {
      expect(String(url)).toBe(`https://api.elevenlabs.io/v1/text-to-speech/${DEFAULT_ROGER}`);
      const headers = init!.headers as Record<string, string>;
      expect(headers["xi-api-key"]).toBe(SECRET);
      const body = JSON.parse(String(init!.body));
      expect(body.model_id).toBe("eleven_multilingual_v2");
      expect(body.text).toBe(JOURNEY_TEXT);
      expect(JSON.stringify(body)).not.toContain(SECRET);
      return new Response(mpeg, { status: 200, headers: { "content-type": "audio/mpeg" } });
    });
    vi.stubGlobal("fetch", fetchSpy);
    const res = await handleJourneySpeechRequest(req());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(res.headers.get("cache-control")).toMatch(/public/);
    expect(await dump(res)).not.toContain(SECRET);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(mpeg);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("lets ELEVENLABS_VOICE_NARRATOR override the baked-in Roger id", async () => {
    withoutSavedJourneyFile();
    vi.stubEnv("ELEVENLABS_API_KEY", SECRET);
    vi.stubEnv("ELEVENLABS_VOICE_NARRATOR", VOICE_NARRATOR);
    const fetchSpy = vi.fn(async (url: string) => {
      expect(String(url)).toBe(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_NARRATOR}`);
      return new Response(new Uint8Array([0xff, 0xfb, 1]), { status: 200, headers: { "content-type": "audio/mpeg" } });
    });
    vi.stubGlobal("fetch", fetchSpy);
    const res = await handleJourneySpeechRequest(req());
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("journey Listen control", () => {
  it("places a Listen button on the journey card and does not change Start Story", () => {
    const card = fs.readFileSync(path.join(root, "src/components/RouteMapCard.tsx"), "utf8");
    const button = fs.readFileSync(path.join(root, "src/components/JourneyListenButton.tsx"), "utf8");
    const player = fs.readFileSync(path.join(root, "src/components/ScenePlayer.tsx"), "utf8");
    const page = fs.readFileSync(path.join(root, "src/app/scene/[id]/page.tsx"), "utf8");
    const panel = fs.readFileSync(path.join(root, "src/components/MapPanel.tsx"), "utf8");
    expect(card).toMatch(/JourneyListenButton/);
    expect(card).toMatch(/journeyFile/);
    expect(panel).toMatch(/JourneyListenButton/);
    expect(panel).toMatch(/listenSrc/);
    expect(button).toContain('label = "Listen to journey description"');
    expect(button).toContain("if (!audioSrc || !settings.narration) return null;");
    expect(button).toContain("el.src = audioSrc;");
    expect(button).not.toMatch(/el\.src = `\/api\/speech/);
    expect(page).toMatch(/mapRouteId=\{scene!?\.mapRoute\}/);
    expect(page).toMatch(/staticMapFile\(scene\.mapId\)/);
    const start = player.slice(player.indexOf("const start = async"), player.indexOf("const data ="));
    expect(start).toContain("/api/passage");
    expect(start).not.toContain("/api/speech");
    expect(start).not.toContain("journey");
    // Journey map/text/Listen render even before Start Story sets `data`.
    expect(player).toMatch(/\{\(route \|\| \(data && objective\)\)/);
    const result = player.slice(player.indexOf("route || (data && objective)"), player.indexOf("data && objective &&"));
    expect(result).toContain("RouteMapCard");
  });

  it("covers every maps.json route and map that has description text with a saved MP3", async () => {
    const mapsData = JSON.parse(fs.readFileSync(path.join(root, "src/data/maps.json"), "utf8")) as {
      maps: Record<string, { context?: string }>;
      routes: Record<string, { context?: string }>;
    };
    const { staticJourneyFile, staticMapFile } = await import("@/lib/speech/audioMap");
    // Ur-to-Haran narration waits for Barry's OK on credits; no new audio in this preview.
    // John routes and maps also wait for narration approval (no ElevenLabs calls in the John preview).
    const awaitingJourneyNarration = new Set(["ur-to-haran", "beersheba-to-haran", "haran-to-peniel", "beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen", "judea-to-galilee", "cana-to-capernaum", "bethany-to-jerusalem", "luke-galilee-to-jerusalem"]);
    for (const [id, route] of Object.entries(mapsData.routes)) {
      if (!route.context?.trim()) continue;
      if (awaitingJourneyNarration.has(id)) {
        expect(staticJourneyFile(id), `route ${id} has no audio yet`).toBeUndefined();
        continue;
      }
      const file = staticJourneyFile(id);
      expect(file, `route ${id}`).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", file!.slice(1))), file).toBe(true);
    }
    // Genesis 4–10 narration (including the Table of Nations map) waits for Barry's OK on credits.
    // The new Canaan close-up map also waits; Phase 1 does not add listen audio.
    const awaitingNarration = new Set(["table-of-nations", "canaan", "egypt", "primeval-near-east", "john-land", "john-galilee", "john-samaria", "john-jerusalem", "luke-galilee", "luke-jerusalem-emmaus"]);
    for (const [id, map] of Object.entries(mapsData.maps)) {
      if (!map.context?.trim()) continue;
      if (awaitingNarration.has(id)) {
        expect(staticMapFile(id), `map ${id} has no audio yet`).toBeUndefined();
        continue;
      }
      const file = staticMapFile(id);
      expect(file, `map ${id}`).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", file!.slice(1))), file).toBe(true);
    }
  });
});
