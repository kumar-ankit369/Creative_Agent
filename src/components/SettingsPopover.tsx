"use client";

import { useEffect, useRef } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  ASPECT_RATIO_OPTIONS,
  SUGGESTED_IMAGE_MODELS,
  SUGGESTED_VIDEO_MODELS,
} from "@/lib/prompts";
import type { GenerationSettings } from "@/lib/types";
import { cn } from "@/lib/utils";

type SettingsPopoverProps = {
  open: boolean;
  settings: GenerationSettings;
  defaultAgentModel: string | null;
  onToggleOpen: () => void;
  onClose: () => void;
  onChange: (next: GenerationSettings) => void;
};

export function SettingsPopover({
  open,
  settings,
  defaultAgentModel,
  onToggleOpen,
  onClose,
  onChange,
}: SettingsPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose();
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [open, onClose]);

  const hasCustom =
    settings.aspectRatio !== "auto" ||
    settings.reviewBeforeGenerating ||
    settings.imageModelHint !== "" ||
    settings.videoModelHint !== "" ||
    settings.agentModel.trim() !== "";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onToggleOpen}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
          hasCustom || open
            ? "border-violet-400/40 bg-violet-500/15 text-violet-200"
            : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
        )}
        title="Generation settings"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Controls</span>
        {settings.aspectRatio !== "auto" && (
          <span className="rounded bg-violet-500/25 px-1 text-[10px]">
            {settings.aspectRatio}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute bottom-11 left-0 z-30 w-[300px] rounded-2xl border border-white/12 bg-[#16161c] p-4 shadow-2xl animate-fade-in">
          <div className="space-y-4">
            {/* Aspect Ratio */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Aspect Ratio
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {ASPECT_RATIO_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange({ ...settings, aspectRatio: opt.value })}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-center text-xs transition",
                      settings.aspectRatio === opt.value
                        ? "border-violet-400 bg-violet-500/20 font-medium text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100"
                    )}
                    title={opt.hint}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Review before generating */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div>
                <p className="text-xs font-medium text-zinc-200">Review before generating</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Pause for your approval before spending credits.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.reviewBeforeGenerating}
                onChange={(event) =>
                  onChange({ ...settings, reviewBeforeGenerating: event.target.checked })
                }
                className="mt-1 h-4 w-4 accent-violet-500"
              />
            </label>

            {/* Model hints */}
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Image model preference
                </label>
                <select
                  value={settings.imageModelHint}
                  onChange={(event) =>
                    onChange({ ...settings, imageModelHint: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-violet-400 focus:outline-none"
                >
                  {SUGGESTED_IMAGE_MODELS.map((model) => (
                    <option key={model.value} value={model.value}>
                      {model.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Video model preference
                </label>
                <select
                  value={settings.videoModelHint}
                  onChange={(event) =>
                    onChange({ ...settings, videoModelHint: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-violet-400 focus:outline-none"
                >
                  {SUGGESTED_VIDEO_MODELS.map((model) => (
                    <option key={model.value} value={model.value}>
                      {model.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Agent model override <span className="text-zinc-600">(optional)</span>
                </label>
                <input
                  type="text"
                  value={settings.agentModel}
                  onChange={(event) =>
                    onChange({ ...settings, agentModel: event.target.value })
                  }
                  placeholder={defaultAgentModel || "Default fal agent"}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
