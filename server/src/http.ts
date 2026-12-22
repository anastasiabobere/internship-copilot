const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 2;
const MAX_WAIT_MS = 10_000;

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** GET a JSON document with a timeout. Retries network errors, 429 and 5xx. */
export async function getJson(url: string, retryDelayMs = 1500): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let problem: string;
    let waitMs = retryDelayMs * 2 ** attempt;
    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return await response.json();

      problem = `HTTP ${response.status}`;
      const canRetry = response.status === 429 || response.status >= 500;
      if (!canRetry) attempt = MAX_RETRIES;
      const retryAfterMs = Number(response.headers.get('retry-after')) * 1000;
      if (retryAfterMs > 0) waitMs = Math.min(retryAfterMs, MAX_WAIT_MS);
    } catch (error) {
      problem = errorMessage(error);
    }
    if (attempt >= MAX_RETRIES) throw new Error(`${problem} from ${url}`);
    await sleep(waitMs);
  }
}
