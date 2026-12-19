import type { AgentSnapshotEvent, AnswerPayload, NormalizedArtifact, ProgressStep } from "./types";

const DEMO_IMAGE_MUG =
  "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1200&q=85";
const DEMO_IMAGE_MATCHA =
  "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=960&q=85";
const DEMO_IMAGE_EDITORIAL =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85";
const DEMO_VIDEO_SAMPLE =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pickDemoArtifact(prompt: string): NormalizedArtifact {
  const lower = prompt.toLowerCase();
  if (lower.includes("video") || lower.includes("reel") || lower.includes("animate") || lower.includes("dolly")) {
    return {
      id: `demo_vid_${Date.now()}`,
      url: DEMO_VIDEO_SAMPLE,
      kind: "video",
      title: "Demo Cinematic Clip",
      durationSec: 5,
      model: "demo/veo3-preview",
      prompt,
      isFalArtifact: false,
    };
  }
  if (lower.includes("matcha") || lower.includes("ad") || lower.includes("can") || lower.includes("campaign")) {
    return {
      id: `demo_img_${Date.now()}`,
      url: DEMO_IMAGE_MATCHA,
      kind: "image",
      title: "Demo Campaign Hero Shot",
      width: 960,
      height: 1200,
      model: "demo/flux-pro-preview",
      prompt,
      isFalArtifact: false,
    };
  }
  if (lower.includes("restyle") || lower.includes("mediterranean") || lower.includes("sunlit")) {
    return {
      id: `demo_img_${Date.now()}`,
      url: DEMO_IMAGE_EDITORIAL,
      kind: "image",
      title: "Demo Restyled Editorial",
      width: 1200,
      height: 900,
      model: "demo/flux-edit-preview",
      prompt,
      isFalArtifact: false,
    };
  }
  return {
    id: `demo_img_${Date.now()}`,
    url: DEMO_IMAGE_MUG,
    kind: "image",
    title: "Demo Studio Product Shot",
    width: 1200,
    height: 900,
    model: "demo/flux-pro-preview",
    prompt,
    isFalArtifact: false,
  };
}

/**
 * Simulates a realistic fal Agent SDK streaming turn for Demo Mode
 * (useful before adding a real `FAL_KEY`). Emits the exact same
 * `AgentSnapshotEvent` sequence that the real route emits.
 */
export async function* runDemoStream(params: {
  prompt: string;
  reviewBeforeGenerating?: boolean;
  conversationId?: string;
}): AsyncGenerator<AgentSnapshotEvent> {
  const responseId = `demo_resp_${Date.now()}`;
  const falConversationId = params.conversationId || `demo_conv_${Date.now()}`;
  const isVideo = /\b(video|reel|animate|dolly|clip)\b/i.test(params.prompt);
  const asksQuestions = /\b(ask me|clarifying|campaign|launch)\b/i.test(params.prompt);

  const steps: ProgressStep[] = [
    { id: "s1", label: "Analyze creative brief", status: "running" },
    { id: "s2", label: "Select optimal model & prompt", status: "pending" },
    { id: "s3", label: isVideo ? "Render video clip" : "Generate image", status: "pending" },
  ];

  yield {
    type: "snapshot",
    responseId,
    falConversationId,
    status: "queued",
    statusLabel: "Demo mode: queued task…",
    outputText: "",
    steps,
    artifacts: [],
    pendingInputs: [],
    isDemo: true,
  };

  await delay(450);

  yield {
    type: "snapshot",
    responseId,
    falConversationId,
    status: "in_progress",
    statusLabel: "Analyzing creative brief…",
    outputText: "Got it — breaking down your creative goal and visual direction.",
    steps: [
      { id: "s1", label: "Analyze creative brief", status: "completed" },
      { id: "s2", label: "Select optimal model & prompt", status: "running" },
      { id: "s3", label: isVideo ? "Render video clip" : "Generate image", status: "pending" },
    ],
    artifacts: [],
    pendingInputs: [],
    isDemo: true,
  };

  await delay(650);

  if (asksQuestions) {
    yield {
      type: "done",
      responseId,
      falConversationId,
      status: "waiting_for_input",
      statusLabel: "Waiting for your creative direction",
      outputText:
        "Before I generate your launch visual, pick a mood and setting so the framing matches your audience:",
      steps: [
        { id: "s1", label: "Analyze creative brief", status: "completed" },
        { id: "s2", label: "Confirm art direction", status: "pending" },
        { id: "s3", label: isVideo ? "Render video clip" : "Generate image", status: "pending" },
      ],
      artifacts: [],
      pendingInputs: [
        {
          id: "demo_req_clarify",
          kind: "clarification",
          prompt: "Quick creative direction check (Demo Mode)",
          questions: [
            {
              id: "q_mood",
              text: "What lighting mood fits your brand best?",
              multiple: false,
              allowText: true,
              options: [
                {
                  id: "opt_sunlit",
                  label: "Sunlit Editorial",
                  description: "Warm morning light, crisp shadows, natural textures",
                },
                {
                  id: "opt_neon",
                  label: "Moody Neon",
                  description: "Bold contrast, wet reflections, late-evening vibe",
                },
              ],
            },
          ],
        },
      ],
      isDemo: true,
    };
    return;
  }

  if (params.reviewBeforeGenerating) {
    yield {
      type: "done",
      responseId,
      falConversationId,
      status: "waiting_for_input",
      statusLabel: "Waiting for plan approval",
      outputText: `Here is the proposed generation plan (Demo Mode):\n\n- **Goal:** ${params.prompt}\n- **Model:** ${isVideo ? "`veo3` (video preview)" : "`flux-pro/v1.1` (studio photo)"}\n- **Next step:** Approve to render the sample output below.`,
      steps: [
        { id: "s1", label: "Analyze creative brief", status: "completed" },
        { id: "s2", label: "Draft generation plan", status: "completed" },
        { id: "s3", label: "Awaiting user approval", status: "pending" },
      ],
      artifacts: [],
      pendingInputs: [
        {
          id: "demo_req_approve",
          kind: "approval",
          prompt: `Run this ${isVideo ? "video" : "image"} generation plan?`,
          acceptedAnswers: ["approve", "reject"],
        },
      ],
      isDemo: true,
    };
    return;
  }

  yield {
    type: "snapshot",
    responseId,
    falConversationId,
    status: "in_progress",
    statusLabel: isVideo ? "Rendering video clip (demo)…" : "Generating image (demo)…",
    outputText: `Selected ${isVideo ? "a cinematic video pipeline" : "a studio photography pipeline"}. Generating your preview now…`,
    steps: [
      { id: "s1", label: "Analyze creative brief", status: "completed" },
      { id: "s2", label: "Select optimal model & prompt", status: "completed" },
      { id: "s3", label: isVideo ? "Render video clip" : "Generate image", status: "running" },
    ],
    artifacts: [],
    pendingInputs: [],
    isDemo: true,
  };

  await delay(950);

  const artifact = pickDemoArtifact(params.prompt);
  yield {
    type: "done",
    responseId,
    falConversationId,
    status: "completed",
    statusLabel: "Demo generation complete",
    outputText: `Here's a **Demo Mode** preview for your request! Add a real \`FAL_KEY\` in \`.env.local\` and switch to **Live fal** in the sidebar to run the live fal Agent SDK.\n\nYou can click **Edit** on the card to attach it back as a reference and iterate.`,
    steps: [
      { id: "s1", label: "Analyze creative brief", status: "completed" },
      { id: "s2", label: "Select optimal model & prompt", status: "completed" },
      { id: "s3", label: isVideo ? "Render video clip" : "Generate image", status: "completed" },
    ],
    artifacts: [artifact],
    pendingInputs: [],
    isDemo: true,
  };
}

export async function* runDemoAnswerStream(params: {
  responseId: string;
  falConversationId?: string;
  originalPrompt?: string;
  payload: AnswerPayload;
}): AsyncGenerator<AgentSnapshotEvent> {
  const { responseId, falConversationId, payload } = params;

  if (payload.answer.kind === "approval" && payload.answer.decision === "reject") {
    yield {
      type: "done",
      responseId,
      falConversationId,
      status: "completed",
      statusLabel: "Plan rejected",
      outputText:
        "No problem — I cancelled this generation before spending any credits. Tell me what you'd like to adjust (style, aspect ratio, camera angle, or subject) and I'll draft a revised plan.",
      steps: [
        { id: "s1", label: "Plan paused for review", status: "completed" },
        { id: "s2", label: "Waiting for revisions", status: "completed" },
      ],
      artifacts: [],
      pendingInputs: [],
      isDemo: true,
    };
    return;
  }

  yield {
    type: "snapshot",
    responseId,
    falConversationId,
    status: "in_progress",
    statusLabel: "Applying your choices and generating…",
    outputText: "Thanks! Generating your sample preview with those preferences…",
    steps: [
      { id: "s1", label: "Apply user input", status: "completed" },
      { id: "s2", label: "Render preview asset", status: "running" },
    ],
    artifacts: [],
    pendingInputs: [],
    isDemo: true,
  };

  await delay(900);

  const hint = params.originalPrompt || "campaign hero matcha";
  const artifact = pickDemoArtifact(hint);

  yield {
    type: "done",
    responseId,
    falConversationId,
    status: "completed",
    statusLabel: "Demo generation complete",
    outputText:
      "Here's your **Demo Mode** result based on your input! Switch to **Live fal** with `FAL_KEY` configured in `.env.local` for live generation with the fal Agent SDK.",
    steps: [
      { id: "s1", label: "Apply user input", status: "completed" },
      { id: "s2", label: "Render preview asset", status: "completed" },
    ],
    artifacts: [artifact],
    pendingInputs: [],
    isDemo: true,
  };
}
