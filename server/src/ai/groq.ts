import { errorMessage, sleep } from '../http.ts';

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TIMEOUT_MS = 60_000;
const MAX_TRIES = 6;
/** A longer wait means the daily limit is used up, not the one-minute limit. */
const MAX_WAIT_MS = 90_000;

export interface Question {
  system: string;
  user: string;
  schemaName: string;
  schema: object;
}

/** Sends one question and returns the model's raw text. Tests pass a fake version. */
export type AskModel = (question: Question) => Promise<string>;

/** No further ad can be read now: daily limit, wrong key or an unreachable service. */
export class GroqUnavailableError extends Error {}

export function groqFromEnv(): { ask: AskModel; model: string } | null {
  const key = process.env['GROQ_API_KEY']?.trim();
  const model = process.env['GROQ_MODEL']?.trim();
  if (!key || !model) return null;
  return { model, ask: (question) => askGroq(key, model, question) };
}

export async function askGroq(
  key: string,
  model: string,
  question: Question,
  retryDelayMs = 2000,
): Promise<string> {
  const body = JSON.stringify({
    model,
    temperature: 0,
    max_completion_tokens: 4000,
    reasoning_effort: 'low',
    include_reasoning: false,
    messages: [
      { role: 'system', content: question.system },
      { role: 'user', content: question.user },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: question.schemaName, strict: true, schema: question.schema },
    },
  });

  let problem = '';
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    let waitMs = retryDelayMs * 2 ** attempt;
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        const reply = (await response.json()) as { choices?: { message?: { content?: string } }[] };
        return reply.choices?.[0]?.message?.content ?? '';
      }

      problem = `Groq answered HTTP ${response.status}`;
      if (response.status === 401 || response.status === 403) {
        throw new GroqUnavailableError(`${problem}. Check GROQ_API_KEY in server/.env`);
      }
      if (response.status === 404) {
        throw new GroqUnavailableError(`${problem}. Check GROQ_MODEL in server/.env`);
      }
      // Any other 4xx is about this one ad, for example a text that is too long.
      if (response.status < 500 && response.status !== 429) throw new AdRejectedError(problem);

      const retryAfterMs = Number(response.headers.get('retry-after')) * 1000;
      if (retryAfterMs > MAX_WAIT_MS) {
        const minutes = Math.ceil(retryAfterMs / 60_000);
        throw new GroqUnavailableError(`Groq limit reached. Try again in about ${minutes} min`);
      }
      if (retryAfterMs > 0) waitMs = retryAfterMs;
    } catch (error) {
      if (error instanceof GroqUnavailableError || error instanceof AdRejectedError) throw error;
      problem = errorMessage(error);
    }
    if (attempt < MAX_TRIES - 1) await sleep(waitMs);
  }
  throw new GroqUnavailableError(`${problem} after ${MAX_TRIES} tries`);
}

export class AdRejectedError extends Error {}
