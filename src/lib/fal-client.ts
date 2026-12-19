import { createFalClient, type FalClient } from "@fal-ai/client";

let cachedClient: FalClient | null = null;
let cachedKey: string | null = null;

/**
 * Returns the configured fal API key from the server environment.
 * Supports either `FAL_KEY` or the `FAL_KEY_ID` + `FAL_KEY_SECRET` pair.
 */
export function getFalCredentials(): string | undefined {
  const direct = process.env.FAL_KEY?.trim();
  if (direct) return direct;
  const id = process.env.FAL_KEY_ID?.trim();
  const secret = process.env.FAL_KEY_SECRET?.trim();
  if (id && secret) return `${id}:${secret}`;
  return undefined;
}

export function isFalConfigured(): boolean {
  return Boolean(getFalCredentials());
}

export function getDefaultAgentModel(): string | undefined {
  const model = process.env.FAL_AGENT_MODEL?.trim();
  return model || undefined;
}

/**
 * Creates or returns a cached server-side FalClient instance.
 * Never import this module from Client Components so credentials stay server-only.
 */
export function getFalClient(): FalClient {
  const credentials = getFalCredentials();
  if (!credentials) {
    throw new Error(
      "FAL_KEY is not configured. Add a fal API key with the AGENT permission preset to .env.local or switch to Demo mode."
    );
  }

  if (!cachedClient || cachedKey !== credentials) {
    cachedClient = createFalClient({
      credentials,
      retry: { maxRetries: 3 },
    });
    cachedKey = credentials;
  }

  return cachedClient;
}
