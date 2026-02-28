import type { LlmProvider } from './LLMProvider';
import type { CandidateSelector, HealContext } from '../healing/types';

export class DummyProvider implements LlmProvider {
  name = 'dummy';
  async proposeSelectors(_ctx: HealContext): Promise<CandidateSelector[]> {
    return [
      { selector: "css=button#submit", confidence: 0.5, reason: 'Common testid fallback' },
    ];
  }
}