export type MediaKind = "image" | "video" | "audio" | "3d" | "file";

export type AspectRatioOption = "auto" | "1:1" | "16:9" | "9:16" | "4:3" | "3:4";

export type MediaAttachment = {
  id: string;
  name: string;
  url: string;
  kind: MediaKind;
  mimeType?: string;
  size?: number;
  source: "upload" | "url" | "artifact";
  /** Present when referencing a completed fal Agent artifact without re-uploading. */
  artifactId?: string;
};

export type NormalizedArtifact = {
  id: string;
  url: string;
  kind: MediaKind;
  title?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  model?: string;
  prompt?: string;
  /** True when this artifact came from the real fal Agent SDK (`fal.input_artifact`). */
  isFalArtifact?: boolean;
};

export type PendingQuestionOption = {
  id: string;
  label: string;
  description?: string;
};

export type PendingQuestion = {
  id: string;
  text: string;
  multiple: boolean;
  allowText: boolean;
  options: PendingQuestionOption[];
};

export type NormalizedPendingInput =
  | {
      id: string;
      kind: "clarification";
      prompt: string;
      expiresAt?: string;
      questions: PendingQuestion[];
    }
  | {
      id: string;
      kind: "approval";
      prompt: string;
      expiresAt?: string;
      acceptedAnswers: Array<"approve" | "reject">;
      targetItemId?: string;
      targetRevision?: number;
    };

export type AnswerPayload =
  | {
      inputRequestId: string;
      answer:
        | {
            kind: "answers";
            answers: Array<{
              questionId: string;
              selectedOptionIds: string[];
              text?: string;
            }>;
          }
        | {
            kind: "approval";
            decision: "approve" | "reject";
          };
    };

export type ProgressStep = {
  id: string;
  label: string;
  status: "pending" | "running" | "completed" | "failed";
  detail?: string;
};

export type AgentRunStatus =
  | "idle"
  | "queued"
  | "in_progress"
  | "waiting_for_input"
  | "completed"
  | "incomplete"
  | "failed"
  | "cancelled";

export type GenerationSettings = {
  aspectRatio: AspectRatioOption;
  reviewBeforeGenerating: boolean;
  agentModel: string;
  imageModelHint: string;
  videoModelHint: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  attachments?: MediaAttachment[];
  // Assistant-specific run metadata
  responseId?: string;
  status?: AgentRunStatus;
  statusLabel?: string;
  steps?: ProgressStep[];
  artifacts?: NormalizedArtifact[];
  pendingInputs?: NormalizedPendingInput[];
  error?: string;
  startedAt?: number;
  completedAt?: number;
  isDemo?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  falConversationId?: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  mode: "live" | "demo";
};

export type AgentSnapshotEvent = {
  type: "snapshot" | "done" | "error";
  responseId?: string;
  falConversationId?: string;
  status?: AgentRunStatus;
  statusLabel?: string;
  outputText?: string;
  steps?: ProgressStep[];
  artifacts?: NormalizedArtifact[];
  pendingInputs?: NormalizedPendingInput[];
  error?: string;
  isDemo?: boolean;
};

export type HealthStatus = {
  falConfigured: boolean;
  defaultAgentModel: string | null;
  demoAvailable: boolean;
};

export type StarterRecipe = {
  id: string;
  title: string;
  subtitle: string;
  category: "Image" | "Video" | "Edit" | "Campaign";
  prompt: string;
  aspectRatio: AspectRatioOption;
  reviewBeforeGenerating?: boolean;
};
