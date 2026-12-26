/**
 * Centralized LLM provider service.
 * Never exposes API keys to frontend. Supports timeouts, bounded retry,
 * token usage logging, and graceful fallback when unconfigured or down.
 */

const DEFAULT_TIMEOUT_MS = 6000;
const MAX_RETRIES = 1;

let totalTokensUsed = 0;

export function getAiStatus() {
  const configured = Boolean(process.env.AI_API_KEY);
  return {
    configured,
    provider: configured ? process.env.AI_PROVIDER || 'openai-compatible' : 'deterministic-fallback',
    model: configured ? process.env.AI_MODEL || 'gpt-4o-mini' : 'grounded-template',
    totalTokensUsed,
  };
}

export async function generateCompletion({
  systemPrompt,
  userPrompt,
  maxTokens = 160,
  temperature = 0.2,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!process.env.AI_API_KEY) {
    return null;
  }

  const baseUrl = (process.env.AI_API_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: maxTokens,
          temperature,
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        if (attempt < MAX_RETRIES && response.status >= 500) {
          continue;
        }
        return null;
      }

      const data = await response.json();
      const used = Number(data?.usage?.total_tokens) || 0;
      totalTokensUsed += used;

      const text = data?.choices?.[0]?.message?.content?.trim();
      return text || null;
    } catch {
      clearTimeout(timer);
      if (attempt >= MAX_RETRIES) {
        return null;
      }
    }
  }

  return null;
}
