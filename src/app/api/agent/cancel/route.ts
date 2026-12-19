import { NextResponse } from "next/server";
import { z } from "zod";
import { getFalClient, isFalConfigured } from "@/lib/fal-client";
import { normalizeAgentResponse } from "@/lib/normalize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CancelSchema = z.object({
  responseId: z.string().min(1),
  mode: z.enum(["live", "demo"]).default("live"),
});

export async function POST(request: Request) {
  let body: z.infer<typeof CancelSchema>;
  try {
    body = CancelSchema.parse(await request.json());
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid cancel payload." },
      { status: 400 }
    );
  }

  if (body.mode === "demo") {
    return NextResponse.json({ status: "cancelled", responseId: body.responseId });
  }

  if (!isFalConfigured()) {
    return NextResponse.json({ error: "FAL_KEY is not configured." }, { status: 400 });
  }

  try {
    const fal = getFalClient();
    const cancelled = await fal.agent.responses.cancel(body.responseId);
    return NextResponse.json(normalizeAgentResponse(cancelled, "done"));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to cancel task.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
