/**
 * Server-side OpenAI GPT-6.3 Astra integration adapter (placeholder scaffold).
 *
 * Security policy:
 * - OPENAI_API_KEY is read strictly on the server via process.env.
 * - Never forward API keys or raw credentials to the browser.
 * - Do NOT call Gemini here; production inference is reserved for OpenAI GPT-6.3 Astra.
 */

export interface OpenAIAstraStatus {
  configured: boolean;
  mode: 'demo' | 'live';
  targetModel: string;
  endpoint: string;
}

export function getOpenAIAstraStatus(): OpenAIAstraStatus {
  const hasKey = Boolean(
    process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai')
  );

  return {
    configured: hasKey,
    mode: 'demo',
    targetModel: process.env.OPENAI_MODEL || 'gpt-6.3-astra',
    endpoint: '/api/ai/assistant',
  };
}
