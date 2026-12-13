import { GEMINI_FALLBACK, parseTranscript } from "@/lib/parser";
import { ParseRequest, type ParseResponse } from "@/lib/types";

// Public route that spends the server's LLM quota: cap it per client IP.
const WINDOW_MS = 60_000;
const LIMIT = 30;
const hits = new Map<string, { count: number; reset: number }>();

function clientIp(req: Request) {
  // A proxy appends the real address last; earlier entries are client-supplied and spoofable.
  const fwd = req.headers.get("x-forwarded-for")?.split(",");
  return fwd?.[fwd.length - 1]?.trim() || req.headers.get("x-real-ip") || "local";
}

function throttled(req: Request) {
  const now = Date.now();
  if (hits.size > 10_000) hits.clear(); // never let the map grow unbounded
  for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
  const ip = clientIp(req);
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  h.count += 1;
  return h.count > LIMIT;
}

export async function POST(req: Request) {
  if (throttled(req)) return Response.json({ error: "too many requests" }, { status: 429 });

  const body = ParseRequest.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad request" }, { status: 400 });

  const provider = process.env.PARSER_PROVIDER === "adaption" ? "adaption" : "gemini";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const entry = await parseTranscript(body.data.transcript, body.data.customers, provider, AbortSignal.timeout(8000), attempt ? GEMINI_FALLBACK : undefined);
      return Response.json({ ...entry, parser: provider } satisfies ParseResponse);
    } catch (e) {
      console.error(`parse attempt ${attempt + 1} failed (${provider}):`, e instanceof Error ? e.message : "unknown");
    }
  }
  return Response.json({ error: "retry" }, { status: 502 });
}
