# GoStudio Creative Agent — One-Page Write-Up

## 1. User Problems I Focused On

When someone opens a generative media agent for the first time, four friction points usually kill trust fast:

1. **Blank-prompt paralysis**: Users don't know how detailed a prompt needs to be or whether to ask for a plan first.
2. **Black-box waiting**: Video and multi-step image jobs take seconds to minutes. A spinner with no progress feels broken, and users worry a refresh lost their work.
3. **Surprise credit spend & ambiguity**: Generating immediately on an underspecified prompt wastes money and produces off-brand assets.
4. **Clunky iteration**: Editing a generated result shouldn't require downloading the file and re-uploading it just to tweak the lighting or animate it.

Every Version 1 feature maps directly to one of those problems.

---

## 2. Version 1 — What I Shipped Live

1. **Streaming chat thread** (`agent.stream()` via server-side SSE proxy): Keeps `FAL_KEY` off the browser while updating the UI on every response snapshot.
2. **Live progress card + graceful recovery**: Shows queued/running steps, elapsed time, a **Stop** button (`agent.responses.cancel`), and a **Reconnect** button (`agent.responses.stream(responseId)`) if a stream drops.
3. **Inline clarification & approval cards**: Renders `response.pending_inputs` using the exact SDK schema (`question_id`, `selected_option_ids`, `approve`/`reject`) and submits via `agent.responses.answer()` with idempotency keys.
4. **Multimodal reference loop**: Drag-and-drop file uploads (`fal.storage.upload`), public URL attachments, and one-click **Edit** on any generated image/video that attaches completed fal outputs via `fal.input_artifact` without re-uploading.
5. **Generation controls**: Aspect ratio picker, image/video model preferences, optional agent model override, and a **Review before generating** toggle wired to `fal.generation_settings_overrides`.
6. **Persistent history & starter recipes**: Local conversation history (`localStorage`) preserving `fal.conversation_id` across follow-ups, plus four one-click starter recipes on the empty state.
7. **Clearly labeled Demo Mode**: Uses the exact same SSE snapshot contract as live mode so reviewers can walk through streaming, clarifying questions, approvals, and media cards immediately before adding a `FAL_KEY`.

---

## 3. Version 2 — What I Left Out (and Why)

In priority order:

1. **User login & cloud persistence**: Essential for multi-device studios, but adds auth/DB setup that would have eaten half the 1–2 day budget without improving the core creative loop.
2. **Asset library & version lineage**: Helps power users find past generations and compare branches, once single-thread editing already works well.
3. **Custom saved skills**: High leverage for repeat workflows, but starter recipes solve 80% of first-time user discovery in V1.
4. **Generative OpenUI forms**: Great upgrade for rich art-direction controls (camera, lighting, storyboards) once baseline clarification/approval cards are proven.
5. **Cost estimation & credit guardrails**: Protects users from expensive video batches by surfacing `conversations.generationSummary()` before approving a plan.
6. **Audio & 3D viewers**: Niche compared to image/video for a V1 creative agent; currently surfaced cleanly as inline audio / download links.

---

## 4. Key Trade-offs & Technical Decisions

- **Server-side SSE proxy over direct browser calls**: The fal Agent SDK requires an `AGENT`-scoped key that must never ship in client bundles. Wrapping `agent.stream()` in Next.js Route Handlers keeps the key secure and lets both live and demo modes emit the exact same normalized `AgentSnapshotEvent` stream.
- **Replacing snapshots, not appending deltas**: The fal Agent SDK yields *complete* `AgentResponseView` snapshots whose convenience fields (`output_text`, `artifacts`, `pending_inputs`) are derived getters omitted by `JSON.stringify`. Reading them explicitly in `src/lib/normalize.ts` avoids both duplicated text and silently dropped media.
- **`localStorage` over a database**: Keeps setup zero-config for reviewers (`npm install && npm run dev`) while still delivering full history, reopen/delete, and multi-turn `fal.conversation_id` continuity.
- **Demo mode parity**: Instead of mocking inside React components with ad-hoc timers, demo mode runs through the same `/api/agent/*` SSE endpoints as live mode so the UI exercises identical parsing, loading, approval, and artifact paths.

---

## 5. What I Learned

- **Check alpha packages carefully**: The npm `alpha` dist-tag (`@fal-ai/client@1.11.0-alpha.6`) did **not** actually export `.agent`, whereas the version pinned in the docs (`@fal-ai/client@1.11.0-alpha.4`) contained the full `src/agent/*` module. Inspecting `node_modules` directly caught this before writing a single API route — and exact-pinning prevented semver `^` from silently upgrading past it.
- **Decouple client disconnect from server execution**: In the fal Agent SDK, aborting a `fetch` stream only stops local observation; true cancellation requires `agent.responses.cancel(responseId)`. Designing **Stop** vs. **Reconnect** around that distinction makes long video generations much safer and more predictable for users.
