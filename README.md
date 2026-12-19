# GoStudio Creative Agent

An AI creative agent chat web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and the **fal Agent SDK (`@fal-ai/client@1.11.0-alpha.4`)**. Users describe what they want to create or edit, attach photos/videos/URLs, answer clarifying questions or approve plans inline, and get images or videos back in a streaming thread.

> **Product Engineering Assignment — GoStudio.ai**  
> For a concise product narrative, user problems, and trade-offs, see [WRITEUP.md](./WRITEUP.md).

---

## Version 1 — Shipped Live

1. **Streaming chat thread**: Sends prompts to `fal.agent.stream()` via a server-side SSE proxy and renders complete response snapshots in real time while keeping `FAL_KEY` strictly off the browser.
2. **Rich media cards & live progress card**: Images display as interactive cards (expand lightbox, download, one-click **Edit** to re-attach as a reference), videos render in an inline player, and running tasks show live steps, elapsed timer, **Stop** (server cancellation), and **Reconnect** recovery.
3. **Interactive questions & approvals**: Renders `response.pending_inputs` (`clarification` and `approval` items) as inline cards and resumes the same response via `agent.responses.answer()` with idempotency keys.
4. **Reference media uploads & URL attachments**: Drag-and-drop or browse to upload images/videos/files via `fal.storage.upload()`, paste public `http(s)` URLs, or reuse completed artifacts directly (`fal.input_artifact`) without re-uploading.
5. **Generation controls**: Aspect ratio picker (`auto`, `1:1`, `16:9`, `9:16`, `4:3`, `3:4`), image/video model preferences, optional agent model override, and **Review before generating** toggle mapped to `fal.generation_settings_overrides`.
6. **Conversation history & persistence**: Create, list, reopen, and delete conversations persisted in `localStorage`, retaining `fal.conversation_id` so follow-ups keep context.
7. **Starter recipes**: One-click creative templates (Product Hero Shot, Cinematic Video Reel, Restyle & Edit Photo, Launch Ad Concept) so first-time users get great results immediately.
8. **Clearly labeled Demo Mode**: Optional preview toggle using the exact same SSE snapshot contract so reviewers can explore the full interactive UX (streaming, questions, approvals, image/video cards) before configuring a `FAL_KEY`.

## Version 2 — What I Would Build Next (Priority Order)

1. **User login & cloud database (Postgres/Supabase)**: Move conversations and assets off `localStorage` so users keep their studio across devices and sessions.
2. **Cross-thread asset library & edit lineage**: Browse all generated media in one gallery and visualize parent → edit → video chains.
3. **Custom saved skills (user-authored recipes)**: Let users save their own prompt templates, aspect ratios, models, and approval preferences for one-click reuse.
4. **Schema-driven OpenUI forms**: Replace generic clarification cards with rich OpenUI forms for lighting, camera movement, and storyboard art direction.
5. **Pre-generation cost preview & credit guardrails**: Display estimated spend from fal's generation cost summary before approval so users avoid surprises on batch video jobs.
6. **Audio & 3D viewers**: Dedicated waveform player and interactive GLB/3D preview viewer for non-image/video artifacts.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4
- **SDK**: `@fal-ai/client@1.11.0-alpha.4` *(pinned exact — see SDK note below)*
- **Validation & Rendering**: `zod`, `react-markdown`, `lucide-react`

> **Alpha SDK version note**: At the time of building, `@fal-ai/client@1.11.0-alpha.4` is the version documented by the fal Agent SDK quickstart and includes `src/agent/*`. The newer `1.11.0-alpha.6` tag does not export `.agent`, so `package.json` pins `1.11.0-alpha.4` explicitly.

---

## Prerequisites

- **Node.js** `>= 18.0.0` (Node 22.22+ recommended by the fal Agent SDK docs; verified locally on Node 20.20.2)
- A **fal API key** with the **`AGENT`** permission preset from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys) *(optional if previewing in Demo Mode)*

---

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `FAL_KEY` | Yes (for Live mode) | fal API key with the **`AGENT`** permission preset. Kept strictly server-side. Alternatively, fal also supports `FAL_KEY_ID` + `FAL_KEY_SECRET`. |
| `FAL_AGENT_MODEL` | No | Optional default agent reasoning model ID override (leave empty to use fal's default). |

---

## Setup & Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add your FAL_KEY

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- If `FAL_KEY` is configured, the header shows **fal Agent Live** and prompts run directly against the fal Agent SDK.
- If `FAL_KEY` is not yet configured, click **Try Demo Mode** (or toggle **Demo** in the sidebar footer) to preview the complete streaming, clarification, approval, and media-card workflow locally.

### Production Build & Typecheck

```bash
npm run typecheck
npm run build
npm run start
```

---

## Architecture Overview

All credentials stay on the server inside Next.js Route Handlers. The browser talks only to local JSON/SSE endpoints:

```text
src/
├── app/
│   ├── page.tsx                       # Entry page rendering StudioApp
│   ├── layout.tsx & globals.css       # Fonts, theme tokens, markdown styles
│   └── api/
│       ├── health/route.ts            # Reports whether FAL_KEY is configured (never returns the key)
│       ├── upload/route.ts            # Proxies file uploads to fal.storage.upload()
│       └── agent/
│           ├── stream/route.ts        # POST -> fal.agent.stream() -> SSE snapshots
│           ├── resume/route.ts        # POST -> fal.agent.responses.stream(responseId)
│           ├── answer/route.ts        # POST -> fal.agent.responses.answer() -> SSE stream
│           └── cancel/route.ts        # POST -> fal.agent.responses.cancel(responseId)
├── lib/
│   ├── fal-client.ts                  # Server-only singleton createFalClient()
│   ├── normalize.ts                   # Reads SDK getters & maps AgentResponseView -> UI snapshot
│   ├── demo-agent.ts                  # Simulated SSE generator using the exact same snapshot schema
│   ├── sse.ts                         # SSE framing + abort-safe ReadableStream wrapper
│   ├── storage.ts                     # Client-side localStorage persistence
│   ├── prompts.ts                     # Starter recipes & model/aspect-ratio options
│   ├── types.ts                       # Shared domain types
│   └── utils.ts                       # Helpers (URL validation, media kind inference, timers)
└── components/
    ├── StudioApp.tsx                  # Main state orchestrator & SSE stream consumer
    ├── Sidebar.tsx                    # History, new thread, starter recipes, Live/Demo toggle
    ├── EmptyState.tsx                 # First-run welcome screen with one-click recipes
    ├── MessageItem.tsx                # Renders user/assistant bubbles, cards & pending inputs
    ├── ProgressCard.tsx               # Live task status, steps, elapsed timer, Stop & Reconnect
    ├── MediaGallery.tsx               # Image cards (edit/download/zoom) & inline video player
    ├── PendingInputCard.tsx           # Interactive clarification & approval forms
    ├── Composer.tsx                   # Prompt box, drag-drop upload, URL attach & controls
    ├── SettingsPopover.tsx            # Aspect ratio, model hints, review-before-generating
    └── MediaLightbox.tsx              # Full-screen media viewer with quick "Use as reference"
```
