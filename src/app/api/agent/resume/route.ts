import { z } from "zod";
import { getFalClient, isFalConfigured } from "@/lib/fal-client";
import { normalizeAgentResponse } from "@/lib/normalize";
import { createSseResponse } from "@/lib/sse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ResumeSchema = z.object({
  responseId: z.string().min(1),
});

export async function POST(request: Request) {
  let body: z.infer<typeof ResumeSchema>;
  try {
    body = ResumeSchema.parse(await request.json());
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Invalid payload." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!isFalConfigured()) {
    return new Response(JSON.stringify({ error: "FAL_KEY is not configured." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const fal = getFalClient();

  return createSseResponse(async (emit, signal) => {
    let lastSnapshot = null;

    for await (const snapshot of fal.agent.responses.stream(body.responseId, {
      signal,
      maxReconnects: 3,
      reconnectDelayMs: 600,
    })) {
      lastSnapshot = snapshot;
      emit(normalizeAgentResponse(snapshot, "snapshot"));
    }

    if (lastSnapshot && !signal.aborted) {
      emit(normalizeAgentResponse(lastSnapshot, "done"));
    }
  });
}
