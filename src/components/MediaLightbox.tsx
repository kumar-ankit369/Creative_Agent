"use client";

import { useEffect } from "react";
import { Download, Sparkles, X, ExternalLink } from "lucide-react";
import type { NormalizedArtifact } from "@/lib/types";

type MediaLightboxProps = {
  artifact: NormalizedArtifact | null;
  onClose: () => void;
  onUseAsReference: (artifact: NormalizedArtifact) => void;
};

export function MediaLightbox({
  artifact,
  onClose,
  onUseAsReference,
}: MediaLightboxProps) {
  useEffect(() => {
    if (!artifact) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [artifact, onClose]);

  if (!artifact) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Media preview"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121217] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-zinc-100">
              {artifact.title || (artifact.kind === "video" ? "Generated Video" : "Generated Image")}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="uppercase tracking-wider">{artifact.kind}</span>
              {artifact.width && artifact.height ? (
                <span>
                  {artifact.width} × {artifact.height}
                </span>
              ) : null}
              {artifact.durationSec ? <span>{artifact.durationSec}s</span> : null}
              {artifact.model ? (
                <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                  {artifact.model}
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Media canvas */}
        <div className="flex min-h-[280px] flex-1 items-center justify-center overflow-auto bg-[#070709] p-4">
          {artifact.kind === "video" ? (
            <video
              src={artifact.url}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-[68vh] w-auto rounded-lg"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={artifact.url}
              alt={artifact.title || "Generated artwork"}
              className="max-h-[68vh] w-auto rounded-lg object-contain"
            />
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
          <p className="max-w-xl truncate text-xs text-zinc-400">
            {artifact.prompt || "Created with GoStudio Creative Agent"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUseAsReference(artifact);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violet-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Use as reference
            </button>
            <a
              href={artifact.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </a>
            <a
              href={artifact.url}
              download={artifact.title || `gostudio-${artifact.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
