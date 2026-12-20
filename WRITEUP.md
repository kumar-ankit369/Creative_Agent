# GoStudio Creative Agent: One-Page Write-Up

**Kumar Ankit** · [Live app](https://creativeagent-rust.vercel.app/) · [Repo](https://github.com/kumar-ankit369/Creative_Agent)

## 1. User problems I focused on

A first-time user of a generative media agent loses trust fast, for four reasons:

1. **Blank-prompt paralysis**: they don't know how detailed a prompt should be.
2. **Black-box waiting**: video jobs take minutes; a bare spinner feels broken, and a refresh feels like lost work.
3. **Surprise spend & ambiguity**: generating straight from a vague prompt wastes credits and gives off-brand results.
4. **Clunky iteration**: tweaking a result shouldn't mean downloading and re-uploading it.

## 2. Version 1: what I shipped

| Problem | Feature |
| --- | --- |
| Blank prompt | Four one-click **starter recipes**; clearly labeled **Demo Mode** with the same SSE contract as live mode |
| Black-box waiting | **Streaming thread** via a server-side SSE proxy, **live progress card** (steps, timer), **Stop** (`responses.cancel`) and **Reconnect** (`responses.stream`) |
| Surprise spend | Inline **clarification & approval cards** (`pending_inputs` → `responses.answer()` with idempotency keys) and a **Review before generating** toggle |
| Clunky iteration | Drag-drop/URL uploads, one-click **Edit** that reuses outputs via `fal.input_artifact`, aspect-ratio and model controls, `localStorage` history keeping `fal.conversation_id` |

## 3. Version 2: what I left out, and why (priority order)

1. **Login & cloud database**: needed for multi-device use, but auth/DB setup would have eaten half the time budget without improving the core creative loop.
2. **Asset library & edit lineage**: valuable once single-thread editing is solid.
3. **Custom saved skills**: high leverage, but starter recipes cover most first-time discovery.
4. **OpenUI art-direction forms**: a strong upgrade once basic clarification cards are proven.
5. **Cost preview & guardrails** (`generationSummary()`): protects batch video spend.
6. **Audio & 3D viewers**: niche next to image/video for V1.

## 4. Key trade-offs

- **Server-side SSE proxy over direct browser calls**: the `AGENT`-scoped key must never reach the client. Live and demo modes emit the same normalized snapshot stream.
- **Replace snapshots, don't append deltas**: the SDK yields complete response snapshots whose convenience fields (`output_text`, `artifacts`, `pending_inputs`) are getters that `JSON.stringify` omits. Reading them explicitly in `normalize.ts` avoids duplicated text and dropped media.
- **`localStorage` over a database**: zero-config for reviewers (`npm install && npm run dev`) while keeping history and multi-turn context.

## 5. What I learned

- **Verify alpha packages**: the npm `alpha` tag (`1.11.0-alpha.6`) didn't export `.agent`; the documented `alpha.4` did. Checking `node_modules` first and exact-pinning avoided a silent break.
- **Disconnecting is not cancelling**: aborting the fetch only stops local observation; real cancellation needs `responses.cancel(responseId)`. Designing **Stop** and **Reconnect** around that makes long video jobs safer.
