// src/healing/prompt.ts
import type { HealContext } from '../healing/types';

export function buildPrompt(ctx: HealContext): string {
  // Keep it small: LLM only needs enough DOM context to propose alternatives.
  const html = ctx.htmlSnippet ?? '';
  return `
  A Playwright locator action failed. Suggest alternative Playwright selectors to fix the error locator.
  
  Return ONLY JSON array:
  [
    {"selector":"css=... or text=... or role=...","confidence":0.0-1.0,"reason":"short"}
  ]
  
  Rules:
  - The new selector should target the same element intended by the original selector, based on the page context and error message.
  - Prefer stable attributes: data-testid, aria-label, role, name.
  - Use Playwright selector engine prefixes when helpful: css=, text=, role=.
  - Each object in the Clickable Elements has: tagName, text, xpath, attributes (aria-label, placeholder, href, etc.).
  - Provide 3 candidates.
  
  Context:
  URL: ${ctx.url}
  Original selector: ${ctx.originalSelector}
  Action: ${ctx.action.kind}
  Error: ${ctx.errorMessage}
  
  Clickable Elements (JSON):
  ${html}
  `.trim();
}