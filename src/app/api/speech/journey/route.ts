import { handleJourneySpeechRequest } from "@/lib/speech/speechRoute";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  return handleJourneySpeechRequest(req);
}
