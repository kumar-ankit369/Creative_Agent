"use client";

import ReactMarkdown from "react-markdown";
import { Film, FileText, Sparkles, User } from "lucide-react";
import type {
  AnswerPayload,
  ChatMessage,
  NormalizedArtifact,
} from "@/lib/types";
import { ProgressCard } from "./ProgressCard";
import { MediaGallery } from "./MediaGallery";
import { PendingInputCard } from "./PendingInputCard";

type MessageItemProps = {
  message: ChatMessage;
  isBusy: boolean;
  onInspectArtifact: (artifact: NormalizedArtifact) => void;
  onUseAsReference: (artifact: NormalizedArtifact) => void;
  onSubmitAnswer: (messageId: string, payload: AnswerPayload) => void;
  onCancel: (messageId: string) => void;
  onResume: (messageId: string) => void;
};

export function MessageItem({
  message,
  isBusy,
  onInspectArtifact,
  onUseAsReference,
  onSubmitAnswer,
  onCancel,
  onResume,
}: MessageItemProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="flex max-w-[85%] flex-col items-end gap-2 sm:max-w-[75%]">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#141419]"
                >
                  {att.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={att.url}
                      alt={att.name}
                      className="h-24 w-24 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 items-center gap-2 px-3 text-xs text-zinc-300">
                      {att.kind === "video" ? (
                        <Film className="h-4 w-4 text-violet-400" />
                      ) : (
                        <FileText className="h-4 w-4 text-zinc-400" />
                      )}
                      <span className="max-w-[160px] truncate">{att.name}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2.5">
            <div className="rounded-2xl rounded-tr-sm border border-violet-500/25 bg-violet-600/20 px-4 py-2.5 text-sm leading-relaxed text-zinc-100 whitespace-pre-wrap">
              {message.content}
            </div>
            <div className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 sm:flex">
              <User className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 animate-fade-in">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/15 text-violet-300">
        <Sparkles className="h-3.5 w-3.5" />
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-300">GoStudio Agent</span>
          {message.isDemo && (
            <span className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-300">
              Demo preview
            </span>
          )}
        </div>

        {message.status && (
          <ProgressCard
            status={message.status}
            statusLabel={message.statusLabel}
            steps={message.steps}
            startedAt={message.startedAt}
            completedAt={message.completedAt}
            error={message.error}
            responseId={message.responseId}
            onCancel={() => onCancel(message.id)}
            onResume={() => onResume(message.id)}
          />
        )}

        {message.content && (
          <div className="studio-prose text-sm text-zinc-200">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        {message.pendingInputs &&
          message.pendingInputs.map((pending) => (
            <PendingInputCard
              key={pending.id}
              input={pending}
              disabled={isBusy}
              onSubmitAnswer={(payload) => onSubmitAnswer(message.id, payload)}
            />
          ))}

        {message.artifacts && message.artifacts.length > 0 && (
          <MediaGallery
            artifacts={message.artifacts}
            onInspect={onInspectArtifact}
            onUseAsReference={onUseAsReference}
          />
        )}
      </div>
    </div>
  );
}
