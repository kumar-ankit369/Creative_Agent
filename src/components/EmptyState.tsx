"use client";

import { ArrowUpRight, Film, Image as ImageIcon, Sparkles, Wand2 } from "lucide-react";
import { STARTER_RECIPES } from "@/lib/prompts";
import type { StarterRecipe } from "@/lib/types";

type EmptyStateProps = {
  onSelectRecipe: (recipe: StarterRecipe) => void;
  mode: "live" | "demo";
  falConfigured: boolean;
  onEnableDemo: () => void;
};

const CATEGORY_ICON = {
  Image: ImageIcon,
  Video: Film,
  Edit: Wand2,
  Campaign: Sparkles,
};

export function EmptyState({
  onSelectRecipe,
  mode,
  falConfigured,
  onEnableDemo,
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-12 text-center animate-fade-in">
      <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/10 text-violet-300 shadow-[0_0_40px_rgba(139,92,246,0.2)]">
        <Sparkles className="h-6 w-6" />
      </div>

      <h1 className="text-balance text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        What do you want to create today?
      </h1>
      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-400">
        Describe an image, video, or campaign idea. Attach photos or URLs to edit,
        review the agent&apos;s plan, and iterate right inside the thread.
      </p>

      {!falConfigured && mode === "live" && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-left text-xs text-amber-200">
          <span>
            <strong className="font-semibold">No FAL_KEY detected.</strong> Add your key to{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">.env.local</code>{" "}
            for live generation, or preview the workflow right now.
          </span>
          <button
            type="button"
            onClick={onEnableDemo}
            className="rounded-lg bg-amber-400 px-2.5 py-1 font-medium text-zinc-950 transition hover:bg-amber-300"
          >
            Try Demo Mode
          </button>
        </div>
      )}

      {mode === "demo" && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
          Demo Mode active — simulated streaming, approvals, and sample media
        </div>
      )}

      <div className="mt-8 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
        {STARTER_RECIPES.map((recipe) => {
          const Icon = CATEGORY_ICON[recipe.category];
          return (
            <button
              key={recipe.id}
              type="button"
              onClick={() => onSelectRecipe(recipe)}
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#131318] p-4 transition duration-150 hover:border-violet-400/40 hover:bg-[#17171f]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition group-hover:border-violet-400/30 group-hover:text-violet-300">
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-violet-300" />
              </div>

              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-100">{recipe.title}</span>
                  <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                    {recipe.category}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {recipe.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
