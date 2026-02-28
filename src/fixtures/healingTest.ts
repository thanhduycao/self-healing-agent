// src/fixtures/healingTest.ts
import { test as base, type Page, type Locator } from '@playwright/test';
import { Healer } from '../healing/healer';
import { Reporter } from '../report/report';
import { DummyProvider } from '../llm/DummyProvider';
import { OpenAIProvider } from '../llm/OpenAIProvider';
import * as dotenv from 'dotenv';

dotenv.config();

type Fixtures = {
  hPage: Page; // proxied page
};

export const test = base.extend<Fixtures>({
  hPage: async ({ page }, use) => {
    const reporter = new Reporter();

    // Swap provider here
    // const llm = new DummyProvider();
    const llm = new OpenAIProvider({
      apiKey: process.env.OPENAI_API_KEY!,
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      baseUrl: process.env.OPENAI_BASE_URL,
    });

    const healer = new Healer(llm, reporter, {
      maxCandidates: Number(process.env.SELFHEAL_MAX_CANDIDATES ?? '6'),
      captureScreenshot: process.env.SELFHEAL_SCREENSHOT === '1',
    });

    const hPage = makeHealingPage(page, healer);
    await use(hPage);
  },
});

function makeHealingPage(page: Page, healer: Healer): Page {
  // Minimal proxy: wrap locator() only. You can extend to getByRole/getByText/etc later.
  return new Proxy(page as any, {
    get(target, prop, receiver) {
      if (prop === 'locator') {
        return (selector: string, options?: any) => makeHealingLocator(page, selector, healer, options);
      }
      return Reflect.get(target, prop, receiver);
    },
  });
}


function makeHealingLocator(page: Page, selector: string, healer: Healer, options?: any): Locator {
  const baseLocator = page.locator(selector, options);

  return new Proxy(baseLocator as any, {
    get(target, prop, receiver) {
      // Wrap a few high-value actions. Add more as you need.
      if (prop === 'click') {
        return async (opts?: any) => {
          const timeout = Number(process.env.SELFHEAL_ACTION_TIMEOUT ?? '2000'); // 2s
          try {
            console.log(`Trying to click ${selector}`);
            return await baseLocator.click({ timeout, ...opts });
          } catch (err) {
            console.warn(
              `Click failed on ${selector}: ${err instanceof Error ? err.message : String(err)}`
            );
      
            return healer.healAndRetry({
              page,
              originalSelector: selector,
              action: { kind: 'click' },
              error: err,
              run: (sel) => page.locator(sel, options).click({ timeout, ...opts }),
            });
          }
        };
      }

      if (prop === 'fill') {
        return async (value: string, opts?: any) => {
          try {
            return await baseLocator.fill(value, opts);
          } catch (err) {
            return healer.healAndRetry({
              page,
              originalSelector: selector,
              action: { kind: 'fill', value },
              error: err,
              run: (sel) => page.locator(sel, options).fill(value, opts),
            });
          }
        };
      }

      return Reflect.get(target, prop, receiver);
    },
  });
}