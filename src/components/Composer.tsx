"use client";

import { useRef, useState } from "react";
import {
  ArrowUp,
  Film,
  FileText,
  Link2,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import type { GenerationSettings, MediaAttachment } from "@/lib/types";
import { cn, createId, inferMediaKind, isValidHttpUrl } from "@/lib/utils";
import { SettingsPopover } from "./SettingsPopover";

type ComposerProps = {
  value: string;
  attachments: MediaAttachment[];
  settings: GenerationSettings;
  defaultAgentModel: string | null;
  mode: "live" | "demo";
  isBusy: boolean;
  onChangeValue: (val: string) => void;
  onAddAttachment: (att: MediaAttachment) => void;
  onRemoveAttachment: (id: string) => void;
  onChangeSettings: (next: GenerationSettings) => void;
  onSend: () => void;
  onUploadError: (message: string) => void;
};

export function Composer({
  value,
  attachments,
  settings,
  defaultAgentModel,
  mode,
  isBusy,
  onChangeValue,
  onAddAttachment,
  onRemoveAttachment,
  onChangeSettings,
  onSend,
  onUploadError,
}: ComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !isBusy && !uploading;

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    setUploading(true);
    try {
      for (const file of list) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("mode", mode);

        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = (await res.json()) as {
          url?: string;
          name?: string;
          mimeType?: string;
          size?: number;
          kind?: MediaAttachment["kind"];
          error?: string;
        };

        if (!res.ok || !data.url) {
          onUploadError(data.error || `Failed to upload ${file.name}.`);
          continue;
        }

        onAddAttachment({
          id: createId("att"),
          name: data.name || file.name,
          url: data.url,
          kind: data.kind || inferMediaKind({ mimeType: file.type, name: file.name }),
          mimeType: data.mimeType || file.type,
          size: data.size ?? file.size,
          source: "upload",
        });
      }
    } catch (err) {
      onUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAttachUrl = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = urlDraft.trim();
    if (!isValidHttpUrl(trimmed)) {
      onUploadError("Enter a valid public http(s) image, video, or file URL.");
      return;
    }

    const name = trimmed.split("?")[0].split("/").pop() || "Referenced URL";
    onAddAttachment({
      id: createId("url"),
      name,
      url: trimmed,
      kind: inferMediaKind({ url: trimmed, name }),
      source: "url",
    });
    setUrlDraft("");
    setUrlOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSend();
    }
  };

  const handleAutoResize = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-4 pt-2 sm:px-4">
      {/* URL inline popover */}
      {urlOpen && (
        <form
          onSubmit={handleAttachUrl}
          className="mb-2 flex items-center gap-2 rounded-xl border border-white/12 bg-[#16161c] p-2 shadow-lg animate-fade-in"
        >
          <Link2 className="ml-1.5 h-4 w-4 shrink-0 text-zinc-400" />
          <input
            type="url"
            value={urlDraft}
            onChange={(event) => setUrlDraft(event.target.value)}
            placeholder="Paste a public image or video URL (https://…)"
            autoFocus
            className="flex-1 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violet-500"
          >
            Attach
          </button>
          <button
            type="button"
            onClick={() => setUrlOpen(false)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
            aria-label="Close URL input"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      {/* Main composer box */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (event.dataTransfer.files?.length) {
            void uploadFiles(event.dataTransfer.files);
          }
        }}
        className={cn(
          "rounded-2xl border bg-[#131318] transition",
          dragging
            ? "border-violet-400 bg-violet-500/10 ring-2 ring-violet-500/25"
            : "border-white/12 focus-within:border-violet-400/50 focus-within:ring-1 focus-within:ring-violet-500/20"
        )}
      >
        {/* Attachment chips */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-white/[0.06] px-3 pt-3 pb-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative flex items-center gap-2 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a22] pr-2 text-xs text-zinc-200"
              >
                {att.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={att.url}
                    alt={att.name}
                    className="h-10 w-10 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center bg-white/[0.04]">
                    {att.kind === "video" ? (
                      <Film className="h-4 w-4 text-violet-400" />
                    ) : (
                      <FileText className="h-4 w-4 text-zinc-400" />
                    )}
                  </div>
                )}
                <div className="max-w-[140px] py-1">
                  <p className="truncate text-[11px] font-medium">{att.name}</p>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                    {att.source === "artifact" ? "Previous output" : att.kind}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  className="ml-0.5 rounded-full p-0.5 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-100"
                  aria-label={`Remove ${att.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => {
            onChangeValue(event.target.value);
            handleAutoResize(event.target);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            attachments.length > 0
              ? "Describe how to edit, restyle, or animate your reference…"
              : "Describe an image, video, or creative brief…"
          }
          className="max-h-[180px] min-h-[48px] w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
        />

        {/* Bottom action bar */}
        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*,.pdf"
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files) void uploadFiles(event.target.files);
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-50"
              title="Upload reference image or video"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
              ) : (
                <Paperclip className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Upload</span>
            </button>

            <button
              type="button"
              onClick={() => setUrlOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                urlOpen
                  ? "border-violet-400/40 bg-violet-500/15 text-violet-200"
                  : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
              )}
              title="Attach media URL"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">URL</span>
            </button>

            <SettingsPopover
              open={settingsOpen}
              settings={settings}
              defaultAgentModel={defaultAgentModel}
              onToggleOpen={() => setSettingsOpen((prev) => !prev)}
              onClose={() => setSettingsOpen(false)}
              onChange={onChangeSettings}
            />

            {settings.reviewBeforeGenerating && (
              <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300 md:inline">
                Review plan ON
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!canSend}
            onClick={onSend}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-xl transition",
              canSend
                ? "bg-violet-600 text-white hover:bg-violet-500 shadow-sm"
                : "bg-white/[0.06] text-zinc-500 cursor-not-allowed"
            )}
            aria-label="Send message"
            title="Send (Enter)"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <p className="mt-2 text-center text-[10px] text-zinc-600">
        {dragging
          ? "Drop files to attach as reference"
          : "Enter to send · Shift+Enter for new line · Drag & drop images or videos"}
      </p>
    </div>
  );
}
