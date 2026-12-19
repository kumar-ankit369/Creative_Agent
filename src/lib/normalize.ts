import type {
  AgentArtifact,
  AgentInputRequest,
  AgentOperation,
  AgentResponseView,
} from "@fal-ai/client";
import type {
  AgentRunStatus,
  AgentSnapshotEvent,
  MediaKind,
  NormalizedArtifact,
  NormalizedPendingInput,
  ProgressStep,
} from "./types";
import { inferMediaKind } from "./utils";

function mapStatus(response: AgentResponseView): AgentRunStatus {
  if (response.fal.phase === "waiting_for_input" && response.pending_inputs.length > 0) {
    return "waiting_for_input";
  }
  switch (response.status) {
    case "queued":
      return "queued";
    case "in_progress":
      return "in_progress";
    case "completed":
      return "completed";
    case "incomplete":
      return "incomplete";
    case "failed":
      return "failed";
    case "cancelled":
      return "cancelled";
    default:
      return "in_progress";
  }
}

function deriveStatusLabel(status: AgentRunStatus, operations: AgentOperation[]): string {
  const activeOp = operations.find((op) => op.status === "in_progress");
  if (activeOp) {
    const progressMsg = activeOp.progress?.message;
    return progressMsg ? `${activeOp.name}: ${progressMsg}` : activeOp.name;
  }
  switch (status) {
    case "queued":
      return "Queued creative task…";
    case "in_progress":
      return "Planning and generating…";
    case "waiting_for_input":
      return "Waiting for your input";
    case "completed":
      return "Generation complete";
    case "incomplete":
      return "Stopped before full completion";
    case "cancelled":
      return "Task cancelled";
    case "failed":
      return "Generation failed";
    default:
      return "Working…";
  }
}

function normalizeSteps(response: AgentResponseView): ProgressStep[] {
  const steps: ProgressStep[] = [];

  for (const item of response.output) {
    if (item.type === "fal.operation") {
      const stepStatus: ProgressStep["status"] =
        item.status === "completed"
          ? "completed"
          : item.status === "failed" || item.status === "cancelled"
            ? "failed"
            : item.status === "in_progress"
              ? "running"
              : "pending";
      const detail =
        item.error?.message ||
        item.progress?.message ||
        (item.progress?.total
          ? `${item.progress.completed}/${item.progress.total}`
          : undefined);
      steps.push({
        id: item.id,
        label: item.name || item.kind,
        status: stepStatus,
        detail,
      });
    }
  }

  // If no explicit operations yet, surface visible tool activities if available
  if (steps.length === 0 && response.fal.activities?.length) {
    for (const activity of response.fal.activities) {
      if (activity.kind === "tool") {
        steps.push({
          id: activity.id,
          label: activity.label,
          status: activity.status === "completed" ? "completed" : "running",
        });
      }
    }
  }

  return steps;
}

function normalizeArtifacts(artifacts: AgentArtifact[]): NormalizedArtifact[] {
  const normalized: NormalizedArtifact[] = [];

  for (const artifact of artifacts) {
    if (!artifact.files || artifact.files.length === 0) continue;

    // Prefer primary/original file if multiple roles exist
    const primary =
      artifact.files.find((f) => f.role === "primary" || f.role === "output") ??
      artifact.files[0];
    if (!primary?.url) continue;

    const kind: MediaKind =
      artifact.media_type ??
      inferMediaKind({ mimeType: primary.mime_type, url: primary.url });

    const meta = artifact.metadata ?? {};
    const title = typeof meta.title === "string" ? meta.title : undefined;
    const model = typeof meta.model === "string" ? meta.model : undefined;
    const prompt = typeof meta.prompt === "string" ? meta.prompt : undefined;
    const width = typeof meta.width === "number" ? meta.width : undefined;
    const height = typeof meta.height === "number" ? meta.height : undefined;
    const durationSec = typeof meta.duration === "number" ? meta.duration : undefined;

    normalized.push({
      id: artifact.id,
      url: primary.url,
      kind,
      mimeType: primary.mime_type,
      title,
      model,
      prompt,
      width,
      height,
      durationSec,
      isFalArtifact: true,
    });
  }

  return normalized;
}

function normalizePendingInputs(inputs: AgentInputRequest[]): NormalizedPendingInput[] {
  const out: NormalizedPendingInput[] = [];

  for (const req of inputs) {
    if (req.status !== "pending") continue;

    if (req.kind === "approval") {
      out.push({
        id: req.id,
        kind: "approval",
        prompt: req.prompt,
        expiresAt: req.expires_at,
        acceptedAnswers: req.accepted_answers,
        targetItemId: req.target.item_id,
        targetRevision: req.target.revision,
      });
    } else if (req.kind === "clarification") {
      out.push({
        id: req.id,
        kind: "clarification",
        prompt: req.prompt,
        expiresAt: req.expires_at,
        questions: req.questions.map((q) => ({
          id: q.id,
          text: q.text,
          multiple: q.multiple,
          allowText: q.allow_text,
          options: q.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            description: opt.description,
          })),
        })),
      });
    }
  }

  return out;
}

function extractOutputTextWithFallback(response: AgentResponseView): string {
  const direct = response.output_text?.trim();
  if (direct) return direct;

  // Render fallback_text for any fal.block parts if output_text is empty
  const fallbacks: string[] = [];
  for (const item of response.output) {
    if (item.type === "message") {
      for (const part of item.content) {
        if (part.type === "output_text" && part.text.trim()) {
          fallbacks.push(part.text.trim());
        } else if (part.type === "fal.block" && part.fallback_text.trim()) {
          fallbacks.push(part.fallback_text.trim());
        }
      }
    }
  }
  return fallbacks.join("\n\n");
}

/**
 * Converts a live fal Agent SDK `AgentResponseView` into a serializable SSE snapshot.
 * Derived getters (`output_text`, `artifacts`, `pending_inputs`) are read explicitly
 * because `JSON.stringify` omits getters on the raw SDK object.
 */
export function normalizeAgentResponse(
  response: AgentResponseView,
  eventType: "snapshot" | "done" = "snapshot"
): AgentSnapshotEvent {
  const operations = response.output.filter(
    (item): item is AgentOperation => item.type === "fal.operation"
  );
  const status = mapStatus(response);
  const pendingSubmissionError = response.fal.pending_submission?.error?.message;

  return {
    type: eventType,
    responseId: response.id,
    falConversationId: response.fal.conversation_id,
    status,
    statusLabel: deriveStatusLabel(status, operations),
    outputText: extractOutputTextWithFallback(response),
    steps: normalizeSteps(response),
    artifacts: normalizeArtifacts(response.artifacts),
    pendingInputs: normalizePendingInputs(response.pending_inputs),
    error: response.error?.message || pendingSubmissionError || undefined,
    isDemo: false,
  };
}
