// src/llm/OpenAIProvider.ts
import type { LlmProvider } from './LLMProvider';
import type { CandidateSelector, HealContext } from '../healing/types';
import { buildPrompt } from '../prompt/prompt';

export class OpenAIProvider implements LlmProvider {
  name = 'openai';

  constructor(private opts: { apiKey: string; baseUrl?: string; model: string }) {}

  async proposeSelectors(ctx: HealContext): Promise<CandidateSelector[]> {
    // Keep this intentionally minimal — you can replace with the official SDK later.
    const prompt = buildPrompt(ctx);

    const res = await fetch((this.opts.baseUrl ?? 'https://api.openai.com') + '/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.opts.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.opts.model,
        temperature: 0.1,
        messages: [
          { role: 'system', content: 'You output ONLY valid JSON.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    console.log('LLM raw response status:', res);

    if (!res.ok) throw new Error(`LLM request failed: ${res.status} ${await res.text()}`);

    const data = await res.json();
    console.log('LLM full response data:', JSON.stringify(data, null, 2));
    
    let text: string = data.choices?.[0]?.message?.content ?? '[]';
    console.log('LLM raw response text:', text);

    // Strip markdown code blocks if LLM wraps response in ```json ... ```
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

    // Expect JSON like: [{"selector":"css=...","confidence":0.8,"reason":"..."}]
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch (e) { 
      console.error('Failed to parse LLM response:', e);
      return []; 
    }
    console.log('LLM parsed response:', parsed);
    console.log('Is array:', Array.isArray(parsed)); // 👈 debug check
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((x: any) => ({
        selector: String(x.selector ?? ''),
        confidence: typeof x.confidence === 'number' ? x.confidence : undefined,
        reason: typeof x.reason === 'string' ? x.reason : undefined,
      }))
      .filter((c: CandidateSelector) => c.selector.length > 0);
  }
}