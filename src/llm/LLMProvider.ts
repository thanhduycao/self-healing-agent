// src/llm/LlmProvider.ts
import type { CandidateSelector, HealContext } from '../healing/types';

export interface LlmProvider {
  name: string;
  proposeSelectors(ctx: HealContext): Promise<CandidateSelector[]>;
}