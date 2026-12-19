import type { Conversation, GenerationSettings } from "./types";

const CONVERSATIONS_KEY = "gostudio.creative_agent.conversations.v1";
const SETTINGS_KEY = "gostudio.creative_agent.settings.v1";

export const DEFAULT_SETTINGS: GenerationSettings = {
  aspectRatio: "auto",
  reviewBeforeGenerating: false,
  agentModel: "",
  imageModelHint: "",
  videoModelHint: "",
};

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Conversation[];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    // Cap stored threads to avoid hitting localStorage quota
    const trimmed = conversations.slice(0, 50);
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore quota errors gracefully — active session still stays in React state
  }
}

export function loadSettings(): GenerationSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GenerationSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GenerationSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write errors
  }
}
