import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { MediaKind } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function inferMediaKind(input: { mimeType?: string; url?: string; name?: string }): MediaKind {
  const mime = (input.mimeType ?? "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.includes("gltf") || mime.includes("glb") || mime.includes("model/")) return "3d";

  const target = (input.url ?? input.name ?? "").split("?")[0].toLowerCase();
  if (/\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(target)) return "image";
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(target)) return "video";
  if (/\.(mp3|wav|ogg|flac|m4a|aac)$/.test(target)) return "audio";
  if (/\.(glb|gltf|obj|fbx|usdz)$/.test(target)) return "3d";

  // Data URL check
  if ((input.url ?? "").startsWith("data:image/")) return "image";
  if ((input.url ?? "").startsWith("data:video/")) return "video";
  if ((input.url ?? "").startsWith("data:audio/")) return "audio";

  return "file";
}

export function formatElapsed(startedAt?: number, completedAt?: number, nowMs?: number): string {
  if (!startedAt) return "";
  const end = completedAt ?? nowMs ?? Date.now();
  const seconds = Math.max(0, Math.floor((end - startedAt) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${rem.toString().padStart(2, "0")}s`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function truncateTitle(text: string, maxLen = 42): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Untitled Studio";
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
