import OpenAI from 'openai';

export interface OpenAIAstraStatus {
  configured: boolean;
  mode: 'demo' | 'live';
  targetModel: string;
  endpoint: string;
}

const getClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured on the server.');
  return new OpenAI({ apiKey });
};

export function getOpenAIAstraStatus(): OpenAIAstraStatus {
  const hasKey = Boolean(
    process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai')
  );

  return {
    configured: hasKey,
    mode: hasKey ? 'live' : 'demo',
    targetModel: process.env.OPENAI_MODEL || 'gpt-6.3-astra',
    endpoint: '/api/ai/assistant',
  };
}

function extractJson(text: string): unknown {
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first < 0 || last <= first) {
    throw new Error('Astra returned an unreadable analysis. Please retry.');
  }
  return JSON.parse(text.slice(first, last + 1));
}

export async function askAstra(prompt: string): Promise<string> {
  const client = getClient();
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-6.3-astra',
    instructions:
      'You are the AI assistant for an industrial production planning system. Answer using only the supplied context and clearly identify missing data. Do not invent stock, capacity, dates, or production facts. Calculations supplied by the application are authoritative; do not silently replace them.',
    input: prompt,
    max_output_tokens: 1400,
  });
  return response.output_text?.trim() || 'Astra returned an empty response. Please retry.';
}

export async function analyzeProductionPlan(payload: Record<string, unknown>): Promise<unknown> {
  const client = getClient();
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-6.3-astra',
    instructions: [
      'You are an expert industrial APS production planning analyst.',
      'Analyze the provided current-week plan. The application has already calculated quantities, statuses, material balances and shift-capacity summaries; treat those calculations as authoritative.',
      'Identify production risks, objective gaps, overloaded shifts, material shortages, delivery risks, uneven allocations, priority conflicts and useful improvements.',
      'Never invent missing data. If capacity or calendar configuration is incomplete, explicitly state that feasibility cannot be confirmed.',
      'The supplied material figures are inventory snapshots (on-hand minus reserved) and are NOT a deterministic BOM-exploded material requirement calculation. Do not declare a material shortage against production demand unless an authoritative BOM demand calculation is explicitly included in the input.',
      'Do not modify the plan. Recommendations are proposals only and require human approval.',
      'Return ONLY valid JSON with this exact structure:',
      '{"executiveSummary":"string","riskLevel":"low|medium|high|critical","findings":[{"severity":"info|warning|critical","title":"string","detail":"string","referenceCodes":["string"]}],"recommendations":[{"priority":"high|medium|low","title":"string","reason":"string","expectedImpact":"string","suggestedChanges":["string"]}],"dataGaps":["string"]}',
      'Limit findings to 8 and recommendations to 6. Be specific, concise and practical. Do not claim that a recommendation is feasible unless the supplied data supports it.'
    ].join(' '),
    input: `Analyze the following production plan context. Return the complete analysis as valid JSON only.\n\n${JSON.stringify(payload)}`,
    text: { format: { type: 'json_object' } },
    max_output_tokens: 6000,
  });

  const outputText = response.output_text?.trim();
  if (response.status !== 'completed') {
    const reason = response.incomplete_details?.reason || response.status;
    console.error('[Astra planning] Response did not complete:', {
      status: response.status,
      reason,
      outputLength: outputText?.length || 0,
    });
    throw new Error(`Astra planning response did not complete (status: ${response.status}, reason: ${reason}). Please retry.`);
  }
  if (!outputText) throw new Error('Astra returned an empty planning analysis.');
  try {
    return JSON.parse(outputText);
  } catch (error) {
    console.error('[Astra planning] Completed response was not valid JSON:', {
      error: error instanceof Error ? error.message : 'Unknown JSON parse error',
      outputLength: outputText.length,
    });
    throw new Error('Astra completed the analysis but returned JSON that could not be parsed. Check the server terminal for diagnostic details.');
  }
}
