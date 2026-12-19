"use client";

import { Download, Expand, Film, Music, Box, Sparkles, ExternalLink } from "lucide-react";
import type { NormalizedArtifact } from "@/lib/types";
import { cn } from "@/lib/utils";

type MediaGalleryProps = {
  artifacts: NormalizedArtifact[];
  onInspect: (artifact: NormalizedArtifact) => void;
  onUseAsReference: (artifact: NormalizedArtifact) => void;
};

export function MediaGallery({
  artifacts,
  onInspect,
  onUseAsReference,
}: MediaGalleryProps) {
  if (!artifacts || artifacts.length === 0) return null;

  return (
    <div
      className={cn(
        "mt-3 grid gap-3",
        artifacts.length === 1 ? "grid-cols-1 max-w-xl" : "grid-cols-1 sm:grid-cols-2"
      )}
    >
      {artifacts.map((artifact) => {
        if (artifact.kind === "video") {
          return (
            <div
              key={artifact.id}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121217]"
            >
              <div className="relative bg-black">
                <video
                  src={artifact.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[420px] w-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-300">
                  <Film className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span className="truncate">{artifact.title || "Generated Video"}</span>
                  {artifact.durationSec ? (
                    <span className="shrink-0 text-[11px] text-zinc-500">
                      {artifact.durationSec}s
                    </span>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUseAsReference(artifact)}
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-violet-500/15 hover:text-violet-300"
                    title="Use as reference"
                    aria-label="Use video as reference"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspect(artifact)}
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
                    title="Expand"
                    aria-label="Expand video"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={artifact.url}
                    download={artifact.title || `gostudio-${artifact.id}.mp4`}
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
                    title="Download video"
                    aria-label="Download video"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        }

        if (artifact.kind === "audio") {
          return (
            <div
              key={artifact.id}
              className="rounded-2xl border border-white/10 bg-[#121217] p-3.5"
            >
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-zinc-200">
                <Music className="h-4 w-4 text-violet-400" />
                <span className="truncate">{artifact.title || "Generated Audio"}</span>
              </div>
              <audio src={artifact.url} controls className="w-full" />
            </div>
          );
        }

        if (artifact.kind === "3d" || artifact.kind === "file") {
          return (
            <a
              key={artifact.id}
              href={artifact.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#121217] p-3.5 text-xs transition hover:border-violet-400/40"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Box className="h-4 w-4 shrink-0 text-violet-400" />
                <span className="truncate font-medium text-zinc-200">
                  {artifact.title || (artifact.kind === "3d" ? "3D Asset" : "Generated File")}
                </span>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            </a>
          );
        }

        // Default: Image card
        return (
          <div
            key={artifact.id}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#121217]"
          >
            <button
              type="button"
              onClick={() => onInspect(artifact)}
              className="block w-full overflow-hidden bg-[#0a0a0d] text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artifact.url}
                alt={artifact.title || "Generated image"}
                className="max-h-[440px] w-full object-cover transition duration-300 group-hover:scale-[1.015]"
                loading="lazy"
              />
            </button>

            <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-zinc-200">
                  {artifact.title || "Generated Image"}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  {artifact.width && artifact.height ? (
                    <span>
                      {artifact.width}×{artifact.height}
                    </span>
                  ) : null}
                  {artifact.model ? <span className="truncate">{artifact.model}</span> : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onUseAsReference(artifact)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-violet-200"
                  title="Attach this image to edit or animate it"
                >
                  <Sparkles className="h-3 w-3" />
                  Edit
                </button>
                <a
                  href={artifact.url}
                  download={artifact.title || `gostudio-${artifact.id}.png`}
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
                  title="Download image"
                  aria-label="Download image"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
