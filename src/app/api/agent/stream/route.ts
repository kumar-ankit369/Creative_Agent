import { z } from "zod";
import type {
  AgentGenerationPreferences,
  AgentGenerationSettingsOverrides,
  AgentInputContent,
  AgentRequest,
} from "@fal-ai/client";
import { getDefaultAgentModel, getFalClient, isFalConfigured } from "@/lib/fal-client";
import { normalizeAgentResponse } from "@/lib/normalize";
import { runDemoStream } from "@/lib/demo-agent";
import { createSseResponse } from "@/lib/sse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().min(1),
  kind: z.enum(["image", "video", "audio", "3d", "file"]),
  mimeType: z.string().optional(),
  source: z.enum(["upload", "url", "artifact"]),
  artifactId: z.string().optional(),
});

const StreamRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(100000),
  falConversationId: z.string().optional(),
  mode: z.enum(["live", "demo"]).default("live"),
  attachments: z.array(AttachmentSchema).max(20).default([]),
  settings: z
    .object({
      aspectRatio: z.enum(["auto", "1:1", "16:9", "9:16", "4:3", "3:4"]).default("auto"),
      reviewBeforeGenerating: z.boolean().default(false),
      agentModel: z.string().optional(),
      imageModelHint: z.string().optional(),
      videoModelHint: z.string().optional(),
    })
    .default({ aspectRatio: "auto", reviewBeforeGenerating: false }),
});

export async function POST(request: Request) {
  let body: z.infer<typeof StreamRequestSchema>;
  try {
    const raw = await request.json();
    body = StreamRequestSchema.parse(raw);
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Invalid request payload.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Demo mode uses the exact same SSE snapshot contract with zero API spend
  if (body.mode === "demo") {
    return createSseResponse(async (emit, signal) => {
      for await (const event of runDemoStream({
        prompt: body.prompt,
        reviewBeforeGenerating: body.settings.reviewBeforeGenerating,
        conversationId: body.falConversationId,
      })) {
        if (signal.aborted) break;
        emit(event);
      }
    });
  }

  if (!isFalConfigured()) {
    return new Response(
      JSON.stringify({
        error:
          "FAL_KEY is not configured. Add a fal API key (AGENT preset) to .env.local or switch to Demo mode in the sidebar.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const fal = getFalClient();

  // Build structured multimodal content parts when attachments are present
  let input: AgentRequest["input"] = body.prompt;
  if (body.attachments.length > 0) {
    const parts: AgentInputContent[] = [{ type: "input_text", text: body.prompt }];

    for (const att of body.attachments) {
      if (att.source === "artifact" && att.artifactId) {
        parts.push({
          type: "fal.input_artifact",
          artifact_id: att.artifactId,
          revision: 1,
        });
      } else if (att.kind === "image") {
        parts.push({
          type: "input_image",
          image_url: att.url,
        });
      } else {
        parts.push({
          type: "input_file",
          file_url: att.url,
          ...(att.mimeType ? { mime_type: att.mimeType } : {}),
        });
      }
    }

    input = [{ role: "user", content: parts }];
  }

  // Map UI controls to official fal.generation_settings_overrides
  const overrides: AgentGenerationSettingsOverrides = {};
  if (body.settings.aspectRatio !== "auto") {
    overrides.preferences = {
      aspect_ratio: body.settings.aspectRatio as AgentGenerationPreferences["aspect_ratio"],
    };
  }
  if (body.settings.reviewBeforeGenerating) {
    overrides.reviewBeforeGenerating = true;
  }
  const preferredModels: NonNullable<AgentGenerationSettingsOverrides["preferredModels"]> = {};
  if (body.settings.imageModelHint) {
    preferredModels["text-to-image"] = body.settings.imageModelHint;
  }
  if (body.settings.videoModelHint) {
    preferredModels["text-to-video"] = body.settings.videoModelHint;
    preferredModels["image-to-video"] = body.settings.videoModelHint;
  }
  if (Object.keys(preferredModels).length > 0) {
    overrides.preferredModels = preferredModels;
  }

  const modelOverride = body.settings.agentModel?.trim() || getDefaultAgentModel();

  const agentRequest: AgentRequest = {
    input,
    ...(body.falConversationId ? { conversation: body.falConversationId } : {}),
    ...(modelOverride ? { model: modelOverride } : {}),
    ...(Object.keys(overrides).length > 0
      ? { fal: { generation_settings_overrides: overrides } }
      : {}),
  };

  return createSseResponse(async (emit, signal) => {
    let lastSnapshot = null;

    for await (const snapshot of fal.agent.stream(agentRequest, {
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
