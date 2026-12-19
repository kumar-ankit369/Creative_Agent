import type { AgentSnapshotEvent } from "./types";

const encoder = new TextEncoder();

export function formatSseEvent(event: AgentSnapshotEvent): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

/**
 * Wraps an async generator of `AgentSnapshotEvent` objects into a proper
 * Server-Sent Events `Response` compatible with Next.js App Router.
 */
export function createSseResponse(
  producer: (emit: (event: AgentSnapshotEvent) => void, signal: AbortSignal) => Promise<void>
): Response {
  const abortController = new AbortController();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;

      const emit = (event: AgentSnapshotEvent) => {
        if (closed) return;
        try {
          controller.enqueue(formatSseEvent(event));
        } catch {
          closed = true;
        }
      };

      try {
        await producer(emit, abortController.signal);
      } catch (err) {
        if (!abortController.signal.aborted) {
          const message = err instanceof Error ? err.message : "Unexpected agent error.";
          emit({ type: "error", status: "failed", error: message });
        }
      } finally {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed by consumer
          }
        }
      }
    },
    cancel() {
      abortController.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
