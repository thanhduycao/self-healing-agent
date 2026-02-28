// src/report/Reporter.ts
import fs from 'node:fs';
import path from 'node:path';
import type { CandidateSelector } from '../healing/types';

export type HealLogEntry = {
  ts: string;
  url: string;
  healed: boolean;
  originalSelector: string;
  chosenSelector: CandidateSelector | null;
  tried: CandidateSelector[];
  reason: string;
};

export class Reporter {
  private filePath: string;

  constructor(dir = process.env.SELFHEAL_REPORT_DIR ?? 'selfhealing-reports') {
    fs.mkdirSync(dir, { recursive: true });
    this.filePath = path.join(dir, `healing-${Date.now()}.jsonl`);
  }

  log(entry: Omit<HealLogEntry, 'ts'>) {
    const full: HealLogEntry = { ts: new Date().toISOString(), ...entry };
    fs.appendFileSync(this.filePath, JSON.stringify(full) + '\n', 'utf8');
  }
}