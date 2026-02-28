// src/healing/Healer.ts
import type { Page } from '@playwright/test';
import type { HealContext, HealResult, CandidateSelector, HealingAction } from './types';
import type { LlmProvider } from '../llm/LLMProvider';
import { pickBestWorkingSelector } from './validate';
import { Reporter } from '../report/Reporter';
import * as fs from 'fs';
import * as path from 'path';

const EXTRACTOR_PATH = path.resolve(
  __dirname,
  '../script/clickable_extractor.js'
);

export class Healer {
  constructor(
    private llm: LlmProvider,
    private reporter: Reporter,
    private opts: { maxCandidates?: number; captureScreenshot?: boolean } = {}
  ) {}

  async healAndRetry<T>(args: {
    page: Page;
    originalSelector: string;
    action: HealingAction;
    run: (selector: string) => Promise<T>; // how to rerun the action with a selector
    error: unknown;
  }): Promise<T> {
    const url = args.page.url();
    const errorMessage = args.error instanceof Error ? args.error.message : String(args.error);

    const html = await safeGetHtmlSnippet(args.page);
    console.log(html);
    const screenshotBase64 = this.opts.captureScreenshot
      ? await safeScreenshotBase64(args.page)
      : undefined;

    const ctx: HealContext = {
      page: args.page,
      originalSelector: args.originalSelector,
      action: args.action,
      errorMessage,
      url,
      htmlSnippet: html,
      screenshotBase64,
    };

    let candidates: CandidateSelector[] = [];
    try {
      candidates = await this.llm.proposeSelectors(ctx);
      console.log('LLM proposed candidates:', candidates);
    } catch (e) {
      this.reporter.log({
        healed: false,
        originalSelector: args.originalSelector,
        chosenSelector: null,
        tried: [],
        reason: `LLM failed: ${e instanceof Error ? e.message : String(e)}`,
        url,
      });
      throw args.error;
    }

    if (this.opts.maxCandidates) candidates = candidates.slice(0, this.opts.maxCandidates);

    const chosen = await pickBestWorkingSelector(args.page, candidates);
    if (!chosen) {
      this.reporter.log({
        healed: false,
        originalSelector: args.originalSelector,
        chosenSelector: null,
        tried: candidates,
        reason: 'No candidate selector validated on the page',
        url,
      });
      throw args.error;
    }

    // Retry with healed selector
    const result = await args.run(chosen.selector);
    this.reporter.log({
      healed: true,
      originalSelector: args.originalSelector,
      chosenSelector: chosen,
      tried: candidates,
      reason: chosen.reason ?? 'validated candidate',
      url,
    });
    return result;
  }
}

export async function safeGetHtmlSnippet(page: Page): Promise<string> {
  const extractorScript = fs.readFileSync(EXTRACTOR_PATH, 'utf-8');

  const clickableJson = await page.evaluate((script) => {
    // Polyfill getEventListeners which only exists in DevTools context
    if (typeof getEventListeners === 'undefined') {
      (window as any).getEventListeners = () => ({});
    }

    return new Function(`${script}`)();
  }, extractorScript);

  return JSON.stringify(clickableJson, null, 2);
}

async function safeScreenshotBase64(page: Page): Promise<string | undefined> {
  try {
    const buf = await page.screenshot({ fullPage: true });
    return buf.toString('base64');
  } catch {
    return undefined;
  }
}