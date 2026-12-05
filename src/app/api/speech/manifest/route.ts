import { handleSpeechManifestRequest } from "@/lib/speech/speechManifest";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  return handleSpeechManifestRequest(req);
}
