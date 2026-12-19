"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Square,
  Circle,
  Clock,
} from "lucide-react";
import type { AgentRunStatus, ProgressStep } from "@/lib/types";
import { cn, formatElapsed } from "@/lib/utils";

type ProgressCardProps = {
  status: AgentRunStatus;
  statusLabel?: string;
  steps?: ProgressStep[];
  startedAt?: number;
  completedAt?: number;
  error?: string;
  responseId?: string;
  onCancel?: () => void;
  onResume?: () => void;
};

export function ProgressCard({
  status,
  statusLabel,
  steps,
  startedAt,
  completedAt,
  error,
  responseId,
  onCancel,
  onResume,
}: ProgressCardProps) {
  const isRunning = status === "queued" || status === "in_progress";
  const isWaiting = status === "waiting_for_input";
  const isFailed = status === "failed";
  const isCancelled = status === "cancelled";

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  // Hide empty completed card if there were no visible steps
  if (status === "completed" && (!steps || steps.length === 0)) {
    return null;
  }

  const elapsed = formatElapsed(startedAt, completedAt, nowMs);

  const heading =
    statusLabel ||
    (status === "queued"
      ? "Queued creative task…"
      : status === "in_progress"
        ? "Agent is creating…"
        : status === "waiting_for_input"
          ? "Waiting for your input"
          : status === "completed"
            ? "Generation complete"
            : status === "cancelled"
              ? "Task cancelled"
              : "Generation interrupted");

  return (
    <div
      className={cn(
        "rounded-xl border px-3.5 py-2.5 text-xs transition",
        isRunning && "border-violet-500/30 bg-[#14131c] animate-shimmer",
        isWaiting && "border-amber-500/30 bg-amber-500/[0.06]",
        status === "completed" && "border-white/[0.07] bg-white/[0.02]",
        isCancelled && "border-white/[0.08] bg-white/[0.02]",
        isFailed && "border-red-500/30 bg-red-500/[0.06]"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {isRunning && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-violet-400" />}
          {isWaiting && <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
          {status === "completed" && (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          )}
          {(isFailed || isCancelled) && (
            <AlertCircle
              className={cn("h-3.5 w-3.5 shrink-0", isFailed ? "text-red-400" : "text-zinc-400")}
            />
          )}
          <span
            className={cn(
              "truncate font-medium",
              isRunning && "text-violet-100",
              isWaiting && "text-amber-100",
              status === "completed" && "text-zinc-300",
              isCancelled && "text-zinc-400",
              isFailed && "text-red-200"
            )}
          >
            {heading}
          </span>
          {elapsed ? (
            <span className="shrink-0 font-mono text-[11px] text-zinc-500">{elapsed}</span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isRunning && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-zinc-300 transition hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              Stop
            </button>
          )}
          {isFailed && responseId && onResume && (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <RefreshCw className="h-3 w-3" />
              Reconnect
            </button>
          )}
        </div>
      </div>

      {steps && steps.length > 0 && (
        <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2">
          {steps.map((step) => (
            <li key={step.id} className="flex items-start gap-2 text-[11px] text-zinc-400">
              {step.status === "completed" && (
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
              )}
              {step.status === "running" && (
                <Loader2 className="mt-0.5 h-3 w-3 shrink-0 animate-spin text-violet-400" />
              )}
              {step.status === "failed" && (
                <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-red-400" />
              )}
              {step.status === "pending" && (
                <Circle className="mt-0.5 h-3 w-3 shrink-0 text-zinc-600" />
              )}
              <div className="min-w-0">
                <span
                  className={cn(
                    step.status === "running" && "text-zinc-200",
                    step.status === "completed" && "text-zinc-300",
                    step.status === "failed" && "text-red-300"
                  )}
                >
                  {step.label}
                </span>
                {step.detail ? (
                  <span className="ml-1.5 text-zinc-500">— {step.detail}</span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="mt-2 border-t border-red-500/20 pt-2 text-[11px] leading-relaxed text-red-200/90">
          {error}
        </p>
      )}
    </div>
  );
}
