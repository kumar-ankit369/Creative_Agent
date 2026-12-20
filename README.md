# GoStudio Creative Agent

An AI creative agent chat app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and the **fal Agent SDK** (`@fal-ai/client@1.11.0-alpha.4`). Describe what you want to create or edit, attach photos/videos/URLs, answer clarifying questions or approve plans inline, and get images or videos back in a streaming thread.

> **Product Engineering Assignment — GoStudio.ai**
> - **Live app:** https://creativeagent-rust.vercel.app/
> - **One-page write-up:** [WRITEUP.md](./WRITEUP.md) (also attached as PDF in the submission email)

![App screenshot](./docs/screenshot-home.png)

---

## Try it in 30 seconds

1. Open the live app. The header shows **fal Agent Live** when a key is configured.
2. Click a **starter recipe** (e.g. *Product Hero Shot*) or type your own prompt.
3. Answer the clarifying question or approve the plan when the card appears.
4. Watch the progress card, then use **Edit** on the result to iterate without re-uploading.

No key available? Click **Try Demo Mode** to walk through streaming, questions, approvals and media cards using the same SSE contract as live mode.

---

## Version 1 — Shipped Live

1. **Streaming chat thread**: Sends prompts to `fal.agent.stream()` via a server-side SSE proxy and renders complete response snapshots in real time, keeping `FAL_KEY` strictly off the browser.
2. **Rich media cards & live progress card**: Images show as interactive cards (lightbox, download, one-click **Edit** to re-attach as a reference); videos play inline; running tasks show live steps, an elapsed timer, **Stop** (server-side cancellation) and **Reconnect** recovery.
3. **Interactive questions & approvals**: Renders `response.pending_inputs` (`clarification` and `approval`) as inline cards and resumes the same response via `agent.responses.answer()` with idempotency keys.
4. **Reference media uploads & URL attachments**: Drag-and-drop or browse to upload via `fal.storage.upload()`, paste public `http(s)` URLs, or reuse completed artifacts directly (`fal.input_artifact`) without re-uploading.
5. **Generation controls**: Aspect ratio picker (`auto`, `1:1`, `16:9`, `9:16`, `4:3`, `3:4`), image/video model preferences, optional agent model override, and a **Review before generating** toggle mapped to `fal.generation_settings_overrides`.
6. **Conversation history & persistence**: Create, list, reopen and delete conversations in `localStorage`, keeping `fal.conversation_id` so follow-ups retain context.
7. **Starter recipes**: One-click templates (Product Hero Shot, Cinematic Video Reel, Restyle & Edit Photo, Launch Ad Concept) so first-time users get a result immediately.
8. **Clearly labeled Demo Mode**: Preview toggle using the exact same SSE snapshot contract, so the full UX can be explored before configuring a `FAL_KEY`.

## Version 2 — What I Would Build Next (Priority Order)

1. **User login & cloud database (Postgres/Supabase)**: Move conversations and assets off `localStorage` so a studio follows the user across devices.
2. **Cross-thread asset library & edit lineage**: One gallery for all generated media, visualizing parent → edit → video chains.
3. **Custom saved skills (user-authored recipes)**: Save prompt templates, aspect ratios, models and approval preferences for one-click reuse.
4. **Schema-driven OpenUI forms**: Replace generic clarification cards with rich forms for lighting, camera movement and storyboard art direction.
5. **Pre-generation cost preview & credit guardrails**: Show estimated spend from fal's generation summary before approval, to avoid surprises on batch video jobs.
6. **Audio & 3D viewers**: Waveform player and interactive GLB preview for non-image/video artifacts.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4
- **SDK**: `@fal-ai/client@1.11.0-alpha.4` *(pinned exact; see note below)*
- **Validation & rendering**: `zod`, `react-markdown`, `lucide-react`

> **Alpha SDK note**: `@fal-ai/client@1.11.0-alpha.4` is the version documented by the fal Agent SDK quickstart and includes `src/agent/*`. The newer `1.11.0-alpha.6` tag did not export `.agent` when I built this, so `package.json` pins `1.11.0-alpha.4` explicitly.

---

## Prerequisites

- **Node.js `>= 20.9`** (required by Next.js 16; Node 22+ recommended by the fal Agent SDK docs; verified locally on Node 20.20.2)
- A **fal API key** with the **`AGENT`** permission preset from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys) *(optional if you only use Demo Mode)*

---

## Environment Variables

Copy the example file:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `FAL_KEY` | Yes (for Live mode) | fal API key with the **`AGENT`** permission preset. Server-side only; never sent to the browser. Alternatively use `FAL_KEY_ID` + `FAL_KEY_SECRET`. |
| `FAL_AGENT_MODEL` | No | Default agent reasoning model ID override (leave empty to use fal's default). |

---

## Setup & Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add your FAL_KEY

# 3. Start the dev server
npm run dev
```

Open http://localhost:3000.

- With `FAL_KEY` set, the header shows **fal Agent Live** and prompts run against the fal Agent SDK.
- Without it, click **Try Demo Mode** (or use the **Demo** toggle in the sidebar footer).

### Production build & typecheck

```bash
npm run typecheck
npm run build
npm run start
```

### Deploying to Vercel

Import the repo, add `FAL_KEY` (and optionally `FAL_AGENT_MODEL`) under **Project → Settings → Environment Variables**, then redeploy. Streaming routes are Route Handlers, so no extra config is needed.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Header says Demo / no live generation | `FAL_KEY` is missing or lacks the `AGENT` preset. Check `.env.local` and restart `npm run dev`. |
| `agent` is undefined / SDK errors | Make sure `@fal-ai/client` is exactly `1.11.0-alpha.4` (no `^`, no `alpha.6`). |
| Stream drops mid-video | Click **Reconnect** on the progress card. **Stop** cancels the job on the server. |
| Build fails on old Node | Upgrade to Node 20.9+. |

---

## Architecture Overview

All credentials stay on the server inside Next.js Route Handlers. The browser only talks to local JSON/SSE endpoints:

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
