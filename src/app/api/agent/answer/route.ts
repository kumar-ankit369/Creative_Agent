import { z } from "zod";
import type { AgentAnswer } from "@fal-ai/client";
import { getFalClient, isFalConfigured } from "@/lib/fal-client";
import { normalizeAgentResponse } from "@/lib/normalize";
import { runDemoAnswerStream } from "@/lib/demo-agent";
import { createSseResponse } from "@/lib/sse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AnswerSchema = z.object({
  responseId: z.string().min(1),
  falConversationId: z.string().optional(),
  originalPrompt: z.string().optional(),
  mode: z.enum(["live", "demo"]).default("live"),
  idempotencyKey: z.string().min(1).max(200).optional(),
  inputRequestId: z.string().min(1),
  answer: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("approval"),
      decision: z.enum(["approve", "reject"]),
    }),
    z.object({
      kind: z.literal("answers"),
      answers: z
        .array(
          z.object({
            questionId: z.string().min(1),
            selectedOptionIds: z.array(z.string()).max(20),
            text: z.string().max(2000).optional(),
          })
        )
        .min(1)
        .max(20),
    }),
  ]),
});

export async function POST(request: Request) {
  let body: z.infer<typeof AnswerSchema>;
  try {
    body = AnswerSchema.parse(await request.json());
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Invalid answer payload." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (body.mode === "demo") {
    return createSseResponse(async (emit, signal) => {
      for await (const event of runDemoAnswerStream({
        responseId: body.responseId,
        falConversationId: body.falConversationId,
        originalPrompt: body.originalPrompt,
        payload: {
          inputRequestId: body.inputRequestId,
          answer: body.answer,
        },
      })) {
        if (signal.aborted) break;
        emit(event);
      }
    });
  }

  if (!isFalConfigured()) {
    return new Response(JSON.stringify({ error: "FAL_KEY is not configured." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const fal = getFalClient();

  const sdkAnswer: AgentAnswer =
    body.answer.kind === "approval"
      ? { kind: "approval", decision: body.answer.decision }
      : {
          kind: "answers",
          answers: body.answer.answers.map((a) => ({
            question_id: a.questionId,
            selected_option_ids: a.selectedOptionIds,
            ...(a.text && a.text.trim() ? { text: a.text.trim() } : {}),
          })),
        };

  return createSseResponse(async (emit, signal) => {
    const initial = await fal.agent.responses.answer(
      body.responseId,
      {
        input_request_id: body.inputRequestId,
        answer: sdkAnswer,
      },
      {
        signal,
        ...(body.idempotencyKey ? { idempotencyKey: body.idempotencyKey } : {}),
      }
    );

    emit(normalizeAgentResponse(initial, "snapshot"));

    let lastSnapshot = initial;
    for await (const snapshot of fal.agent.responses.stream(body.responseId, {
      signal,
      maxReconnects: 3,
      reconnectDelayMs: 600,
    })) {
      lastSnapshot = snapshot;
      emit(normalizeAgentResponse(snapshot, "snapshot"));
    }

    if (!signal.aborted) {
      emit(normalizeAgentResponse(lastSnapshot, "done"));
    }
  });
}
