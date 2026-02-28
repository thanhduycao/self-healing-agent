// src/healing/types.ts
import type { Page } from '@playwright/test';

export type HealingAction =
  | { kind: 'click' }
  | { kind: 'fill'; value: string }
  | { kind: 'type'; value: string }
  | { kind: 'check' }
  | { kind: 'selectOption'; value: string }
  | { kind: 'press'; value: string };

export type HealContext = {
  page: Page;
  originalSelector: string;     // what the test used
  action: HealingAction;
  errorMessage: string;
  url: string;
  htmlSnippet?: string;         // optional: keep small to limit tokens
  screenshotBase64?: string;    // optional
};

export type CandidateSelector = {
  selector: string;             // e.g. "css=button[data-testid='save']"
  confidence?: number;          // 0..1 (optional)
  reason?: string;              // short explanation (optional)
};

export type HealResult =
  | { healed: false; tried: CandidateSelector[]; reason: string }
  | { healed: true; chosen: CandidateSelector; tried: CandidateSelector[] };