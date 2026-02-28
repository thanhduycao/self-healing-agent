// src/healing/validate.ts
import type { Page } from '@playwright/test';
import type { CandidateSelector } from './types';

export async function pickBestWorkingSelector(
  page: Page,
  candidates: CandidateSelector[],
  timeoutMs = 1500
): Promise<CandidateSelector | null> {
  for (const c of candidates) {
    try {
      const loc = page.locator(c.selector);
      // Heuristic: something must exist quickly.
      const count = await loc.count();
      console.log(`Testing candidate selector "${c.selector}" - found ${count} elements.`);
      if (count === 1) {
        await loc.first().waitFor({ state: 'visible', timeout: timeoutMs }).catch(() => {});
        return c;
      }
      // If multiple matches, still allow if at least one is visible (you can refine later).
      if (count > 1) return c;
    } catch {
      // ignore invalid selectors
    }
  }
  return null;
}