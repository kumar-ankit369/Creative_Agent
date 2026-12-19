"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Sparkles, X } from "lucide-react";
import type {
  AgentSnapshotEvent,
  AnswerPayload,
  ChatMessage,
  Conversation,
  GenerationSettings,
  HealthStatus,
  MediaAttachment,
  NormalizedArtifact,
  StarterRecipe,
} from "@/lib/types";
import {
  DEFAULT_SETTINGS,
  loadConversations,
  loadSettings,
  saveConversations,
  saveSettings,
} from "@/lib/storage";
import { createId, truncateTitle } from "@/lib/utils";
import { Sidebar } from "./Sidebar";
import { EmptyState } from "./EmptyState";
import { MessageItem } from "./MessageItem";
import { Composer } from "./Composer";
import { MediaLightbox } from "./MediaLightbox";

async function consumeSseStream(
  response: Response,
  onEvent: (event: AgentSnapshotEvent) => void
): Promise<void> {
  if (!response.body) {
    throw new Error("Streaming response body was empty.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";

    for (const chunk of chunks) {
      const lines = chunk.split("\n");
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        try {
          onEvent(JSON.parse(jsonStr) as AgentSnapshotEvent);
        } catch {
          // Ignore malformed keep-alive or partial chunk
        }
      }
    }
  }
}

export function StudioApp() {
  const [hydrated, setHydrated] = useState(false);
  const [health, setHealth] = useState<HealthStatus>({
    falConfigured: false,
    defaultAgentModel: null,
    demoAvailable: true,
  });
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [settings, setSettings] = useState<GenerationSettings>(DEFAULT_SETTINGS);
  const [mode, setMode] = useState<"live" | "demo">("live");

  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lightboxArtifact, setLightboxArtifact] = useState<NormalizedArtifact | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const activeStreamAbortRef = useRef<AbortController | null>(null);

  const activeConversation =
    conversations.find((conv) => conv.id === activeConversationId) ?? null;

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4500);
  }, []);

  // Hydrate persisted state and query server health
  useEffect(() => {
    const savedConvs = loadConversations();
    const savedSettings = loadSettings();
    setConversations(savedConvs);
    setSettings(savedSettings);
    if (savedConvs.length > 0) {
      setActiveConversationId(savedConvs[0].id);
      setMode(savedConvs[0].mode);
    }
    setHydrated(true);

    fetch("/api/health")
      .then((res) => res.json() as Promise<HealthStatus>)
      .then((data) => {
        setHealth(data);
        // Only default to Live if user hasn't opened a saved demo thread
        if (!data.falConfigured && savedConvs.length === 0) {
          setMode("live");
        }
      })
      .catch(() => {
        // Leave default state
      });
  }, []);

  // Persist conversations & settings
  useEffect(() => {
    if (!hydrated) return;
    saveConversations(conversations);
  }, [conversations, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveSettings(settings);
  }, [settings, hydrated]);

  // Smoothly auto-scroll thread as messages arrive
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, isBusy]);

  const updateAssistantMessage = useCallback(
    (
      conversationId: string,
      assistantMessageId: string,
      patch: Partial<ChatMessage>,
      falConversationId?: string
    ) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            falConversationId: falConversationId ?? conv.falConversationId,
            updatedAt: Date.now(),
            messages: conv.messages.map((msg) =>
              msg.id === assistantMessageId ? { ...msg, ...patch } : msg
            ),
          };
        })
      );
    },
    []
  );

  const applySnapshot = useCallback(
    (
      conversationId: string,
      assistantMessageId: string,
      event: AgentSnapshotEvent
    ) => {
      const isTerminal =
        event.status === "completed" ||
        event.status === "incomplete" ||
        event.status === "failed" ||
        event.status === "cancelled";

      updateAssistantMessage(
        conversationId,
        assistantMessageId,
        {
          ...(event.responseId ? { responseId: event.responseId } : {}),
          ...(event.status ? { status: event.status } : {}),
          ...(event.statusLabel ? { statusLabel: event.statusLabel } : {}),
          ...(event.outputText !== undefined ? { content: event.outputText } : {}),
          ...(event.steps ? { steps: event.steps } : {}),
          ...(event.artifacts ? { artifacts: event.artifacts } : {}),
          ...(event.pendingInputs ? { pendingInputs: event.pendingInputs } : {}),
          ...(event.error !== undefined ? { error: event.error } : {}),
          ...(event.isDemo !== undefined ? { isDemo: event.isDemo } : {}),
          ...(isTerminal ? { completedAt: Date.now() } : {}),
        },
        event.falConversationId
      );
    },
    [updateAssistantMessage]
  );

  const handleNewChat = () => {
    activeStreamAbortRef.current?.abort();
    setIsBusy(false);
    setActiveConversationId(null);
    setPrompt("");
    setAttachments([]);
  };

  const handleSelectConversation = (id: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (!conv) return;
    setActiveConversationId(id);
    setMode(conv.mode);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
  };

  const handleSelectRecipe = (recipe: StarterRecipe) => {
    setPrompt(recipe.prompt);
    setSettings((prev) => ({
      ...prev,
      aspectRatio: recipe.aspectRatio,
      reviewBeforeGenerating: recipe.reviewBeforeGenerating ?? prev.reviewBeforeGenerating,
    }));
  };

  const handleUseAsReference = (artifact: NormalizedArtifact) => {
    const att: MediaAttachment = {
      id: createId("ref"),
      name: artifact.title || `Generated ${artifact.kind}`,
      url: artifact.url,
      kind: artifact.kind,
      mimeType: artifact.mimeType,
      source: artifact.isFalArtifact ? "artifact" : "url",
      artifactId: artifact.isFalArtifact ? artifact.id : undefined,
    };
    setAttachments((prev) => {
      if (prev.some((item) => item.url === att.url)) return prev;
      return [...prev, att];
    });
    showToast("Attached output as a reference for your next prompt.");
  };

  const handleSend = async () => {
    const trimmedPrompt = prompt.trim();
    if ((!trimmedPrompt && attachments.length === 0) || isBusy) return;

    const effectivePrompt = trimmedPrompt || "Edit or enhance the attached reference media.";
    const sentAttachments = [...attachments];
    setPrompt("");
    setAttachments([]);

    const now = Date.now();
    const userMessage: ChatMessage = {
      id: createId("msg"),
      role: "user",
      content: effectivePrompt,
      createdAt: now,
      attachments: sentAttachments,
    };
    const assistantMessageId = createId("msg");
    const assistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      createdAt: now + 1,
      startedAt: now,
      status: "queued",
      statusLabel: mode === "demo" ? "Starting demo agent…" : "Submitting to fal Agent…",
      isDemo: mode === "demo",
    };

    let targetConversationId = activeConversationId;
    let existingFalConversationId: string | undefined;
    let effectiveMode = mode;

    if (!targetConversationId) {
      targetConversationId = createId("conv");
      const newConversation: Conversation = {
        id: targetConversationId,
        title: truncateTitle(effectivePrompt),
        messages: [userMessage, assistantMessage],
        createdAt: now,
        updatedAt: now,
        mode: effectiveMode,
      };
      setConversations((prev) => [newConversation, ...prev]);
      setActiveConversationId(targetConversationId);
    } else {
      const existing = conversations.find((c) => c.id === targetConversationId);
      existingFalConversationId = existing?.falConversationId;
      effectiveMode = existing?.mode ?? mode;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConversationId
            ? {
                ...conv,
                updatedAt: now,
                messages: [...conv.messages, userMessage, assistantMessage],
              }
            : conv
        )
      );
    }

    const abortController = new AbortController();
    activeStreamAbortRef.current = abortController;
    setIsBusy(true);

    try {
      const res = await fetch("/api/agent/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          prompt: effectivePrompt,
          falConversationId: existingFalConversationId,
          mode: effectiveMode,
          attachments: sentAttachments,
          settings,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Request failed with status ${res.status}.`);
      }

      await consumeSseStream(res, (event) => {
        applySnapshot(targetConversationId!, assistantMessageId, event);
      });
    } catch (err) {
      if (abortController.signal.aborted) {
        updateAssistantMessage(targetConversationId, assistantMessageId, {
          status: "cancelled",
          statusLabel: "Stopped by user",
          completedAt: Date.now(),
        });
      } else {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        updateAssistantMessage(targetConversationId, assistantMessageId, {
          status: "failed",
          statusLabel: "Could not complete request",
          error: message,
          completedAt: Date.now(),
        });
      }
    } finally {
      activeStreamAbortRef.current = null;
      setIsBusy(false);
    }
  };

  const handleSubmitAnswer = async (assistantMessageId: string, payload: AnswerPayload) => {
    if (!activeConversation || isBusy) return;
    const msg = activeConversation.messages.find((m) => m.id === assistantMessageId);
    if (!msg?.responseId) return;

    const prevUserMsg = [...activeConversation.messages]
      .reverse()
      .find((m) => m.role === "user");

    const abortController = new AbortController();
    activeStreamAbortRef.current = abortController;
    setIsBusy(true);

    updateAssistantMessage(activeConversation.id, assistantMessageId, {
      status: "in_progress",
      statusLabel: "Sending your response…",
      pendingInputs: [],
      error: undefined,
    });

    try {
      const res = await fetch("/api/agent/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          responseId: msg.responseId,
          falConversationId: activeConversation.falConversationId,
          originalPrompt: prevUserMsg?.content,
          mode: activeConversation.mode,
          idempotencyKey: createId("ans"),
          inputRequestId: payload.inputRequestId,
          answer: payload.answer,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Failed to submit answer (${res.status}).`);
      }

      await consumeSseStream(res, (event) => {
        applySnapshot(activeConversation.id, assistantMessageId, event);
      });
    } catch (err) {
      if (!abortController.signal.aborted) {
        updateAssistantMessage(activeConversation.id, assistantMessageId, {
          status: "failed",
          statusLabel: "Failed to resume after input",
          error: err instanceof Error ? err.message : "Failed to submit answer.",
          completedAt: Date.now(),
        });
      }
    } finally {
      activeStreamAbortRef.current = null;
      setIsBusy(false);
    }
  };

  const handleCancel = async (assistantMessageId: string) => {
    if (!activeConversation) return;
    const msg = activeConversation.messages.find((m) => m.id === assistantMessageId);

    // Abort local SSE stream first
    activeStreamAbortRef.current?.abort();

    if (msg?.responseId) {
      try {
        await fetch("/api/agent/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            responseId: msg.responseId,
            mode: activeConversation.mode,
          }),
        });
      } catch {
        // Local abort already happened
      }
    }

    updateAssistantMessage(activeConversation.id, assistantMessageId, {
      status: "cancelled",
      statusLabel: "Task cancelled",
      completedAt: Date.now(),
    });
  };

  const handleResume = async (assistantMessageId: string) => {
    if (!activeConversation || isBusy) return;
    const msg = activeConversation.messages.find((m) => m.id === assistantMessageId);
    if (!msg?.responseId || activeConversation.mode === "demo") return;

    const abortController = new AbortController();
    activeStreamAbortRef.current = abortController;
    setIsBusy(true);

    updateAssistantMessage(activeConversation.id, assistantMessageId, {
      status: "in_progress",
      statusLabel: "Reconnecting to running task…",
      error: undefined,
    });

    try {
      const res = await fetch("/api/agent/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({ responseId: msg.responseId }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || "Could not reconnect to task.");
      }

      await consumeSseStream(res, (event) => {
        applySnapshot(activeConversation.id, assistantMessageId, event);
      });
    } catch (err) {
      if (!abortController.signal.aborted) {
        updateAssistantMessage(activeConversation.id, assistantMessageId, {
          status: "failed",
          statusLabel: "Reconnect failed",
          error: err instanceof Error ? err.message : "Reconnect failed.",
          completedAt: Date.now(),
        });
      }
    } finally {
      activeStreamAbortRef.current = null;
      setIsBusy(false);
    }
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#09090b]">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        isOpen={sidebarOpen}
        mode={mode}
        falConfigured={health.falConfigured}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onSelectRecipe={handleSelectRecipe}
        onToggleMode={(nextMode) => {
          setMode(nextMode);
          if (nextMode === "demo") {
            showToast("Demo mode enabled — previewing with simulated agent responses.");
          } else if (!health.falConfigured) {
            showToast("Live fal selected — add FAL_KEY in .env.local to run live tasks.");
          } else {
            showToast("Live fal Agent SDK connected.");
          }
        }}
      />

      {/* Main studio column */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#09090b]/80 px-3 backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-violet-400 lg:hidden" />
              <h2 className="truncate text-sm font-medium text-zinc-200">
                {activeConversation ? activeConversation.title : "New Creative Studio"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={
                mode === "demo"
                  ? "inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200"
                  : health.falConfigured
                    ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
                    : "inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200"
              }
            >
              <span
                className={
                  mode === "demo"
                    ? "h-1.5 w-1.5 rounded-full bg-violet-400"
                    : health.falConfigured
                      ? "h-1.5 w-1.5 rounded-full bg-emerald-400"
                      : "h-1.5 w-1.5 rounded-full bg-amber-400"
                }
              />
              {mode === "demo"
                ? "Demo Mode"
                : health.falConfigured
                  ? "fal Agent Live"
                  : "FAL_KEY missing"}
            </span>
          </div>
        </header>

        {/* Thread viewport */}
        <main className="flex flex-1 flex-col overflow-y-auto">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <EmptyState
              onSelectRecipe={handleSelectRecipe}
              mode={mode}
              falConfigured={health.falConfigured}
              onEnableDemo={() => setMode("demo")}
            />
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-3 py-6 sm:px-4">
              {activeConversation.messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  isBusy={isBusy}
                  onInspectArtifact={setLightboxArtifact}
                  onUseAsReference={handleUseAsReference}
                  onSubmitAnswer={handleSubmitAnswer}
                  onCancel={handleCancel}
                  onResume={handleResume}
                />
              ))}
              <div ref={threadEndRef} className="h-2" />
            </div>
          )}
        </main>

        {/* Composer */}
        <div className="shrink-0 bg-gradient-to-t from-[#09090b] via-[#09090b] to-transparent pt-2">
          <Composer
            value={prompt}
            attachments={attachments}
            settings={settings}
            defaultAgentModel={health.defaultAgentModel}
            mode={mode}
            isBusy={isBusy}
            onChangeValue={setPrompt}
            onAddAttachment={(att) => setAttachments((prev) => [...prev, att])}
            onRemoveAttachment={(id) =>
              setAttachments((prev) => prev.filter((item) => item.id !== id))
            }
            onChangeSettings={setSettings}
            onSend={() => void handleSend()}
            onUploadError={showToast}
          />
        </div>

        {/* Toast banner */}
        {toast && (
          <div className="fixed bottom-28 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-white/15 bg-[#1a1a22] px-4 py-2.5 text-xs text-zinc-100 shadow-2xl animate-fade-in">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 text-zinc-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Lightbox viewer */}
      <MediaLightbox
        artifact={lightboxArtifact}
        onClose={() => setLightboxArtifact(null)}
        onUseAsReference={handleUseAsReference}
      />
    </div>
  );
}
