"use client";

import {
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  X,
  FlaskConical,
  Radio,
} from "lucide-react";
import type { Conversation, StarterRecipe } from "@/lib/types";
import { STARTER_RECIPES } from "@/lib/prompts";
import { cn, formatRelativeTime } from "@/lib/utils";

type SidebarProps = {
  conversations: Conversation[];
  activeConversationId: string | null;
  isOpen: boolean;
  mode: "live" | "demo";
  falConfigured: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onSelectRecipe: (recipe: StarterRecipe) => void;
  onToggleMode: (nextMode: "live" | "demo") => void;
};

export function Sidebar({
  conversations,
  activeConversationId,
  isOpen,
  mode,
  falConfigured,
  onClose,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onSelectRecipe,
  onToggleMode,
}: SidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col border-r border-white/[0.08] bg-[#0e0e12] transition-transform duration-200 lg:static lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none text-white">GoStudio</p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Creative Agent
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* New chat button */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white transition hover:border-violet-400/40 hover:bg-violet-500/15"
          >
            <Plus className="h-3.5 w-3.5" />
            New Studio Thread
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {/* Quick recipes */}
          <div className="mb-5">
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Quick Recipes
            </p>
            <div className="space-y-1">
              {STARTER_RECIPES.map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => {
                    onSelectRecipe(recipe);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-400 transition hover:bg-white/[0.05] hover:text-zinc-100"
                >
                  <span className="truncate">{recipe.title}</span>
                  <span className="shrink-0 text-[10px] text-zinc-600">{recipe.category}</span>
                </button>
              ))}
            </div>
          </div>

          {/* History list */}
          <div>
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Conversations
            </p>
            {conversations.length === 0 ? (
              <p className="px-2 py-3 text-xs text-zinc-500">
                Your creative sessions will appear here.
              </p>
            ) : (
              <div className="space-y-1">
                {conversations.map((conv) => {
                  const active = conv.id === activeConversationId;
                  return (
                    <div
                      key={conv.id}
                      className={cn(
                        "group flex items-center gap-1 rounded-lg px-2 py-1.5 transition",
                        active
                          ? "bg-violet-500/15 text-white"
                          : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          onClose();
                        }}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      >
                        <MessageSquare
                          className={cn(
                            "mt-0.5 h-3.5 w-3.5 shrink-0",
                            active ? "text-violet-300" : "text-zinc-500"
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">{conv.title}</p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-zinc-500">
                            <span>{formatRelativeTime(conv.updatedAt)}</span>
                            {conv.mode === "demo" && (
                              <span className="rounded bg-violet-500/15 px-1 text-violet-300">
                                demo
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="rounded p-1 text-zinc-500 opacity-0 transition hover:bg-red-500/15 hover:text-red-300 group-hover:opacity-100"
                        title="Delete conversation"
                        aria-label={`Delete ${conv.title}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer mode toggle */}
        <div className="border-t border-white/[0.08] p-3">
          <div className="flex rounded-xl border border-white/[0.08] bg-black/30 p-1">
            <button
              type="button"
              onClick={() => onToggleMode("live")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium transition",
                mode === "live"
                  ? "bg-white/10 text-white"
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              <Radio
                className={cn(
                  "h-3 w-3",
                  mode === "live" && falConfigured ? "text-emerald-400" : "text-zinc-500"
                )}
              />
              Live fal
            </button>
            <button
              type="button"
              onClick={() => onToggleMode("demo")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium transition",
                mode === "demo"
                  ? "bg-violet-500/25 text-violet-100"
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              <FlaskConical className="h-3 w-3" />
              Demo
            </button>
          </div>
          <p className="mt-2 px-1 text-[10px] leading-relaxed text-zinc-500">
            {mode === "demo"
              ? "Previewing with simulated agent steps & sample outputs."
              : falConfigured
                ? "Connected to fal Agent SDK (server-side FAL_KEY active)."
                : "Set FAL_KEY in .env.local to run live generations."}
          </p>
        </div>
      </aside>
    </>
  );
}
