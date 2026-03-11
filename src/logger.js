/**
 * Run logger — writes a JSONL entry + human-readable summary to logs/
 *
 * logs/runs.jsonl         — machine-readable, one JSON object per line
 * logs/runs-summary.txt   — human-readable table
 */

import { appendFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { formatCost } from './pricing.js';

const LOGS_DIR = join(import.meta.dirname, '..', 'logs');

function ensureLogs() {
  if (!existsSync(LOGS_DIR)) mkdirSync(LOGS_DIR, { recursive: true });
}

/**
 * @param {object} entry
 * @param {string}  entry.task
 * @param {string}  entry.driver        - 'browser' | 'desktop'
 * @param {number}  entry.steps
 * @param {boolean} entry.passed
 * @param {string}  entry.result
 * @param {object}  entry.totalUsage    - { inputTokens, cachedTokens, outputTokens, inputCost, outputCost, totalCost }
 * @param {number}  entry.durationMs
 * @param {string}  [entry.testName]
 * @param {string}  [entry.error]
 */
export function logRun(entry) {
  ensureLogs();
  const timestamp = new Date().toISOString();
  const record = { timestamp, ...entry };

  // JSONL — one record per line
  appendFileSync(
    join(LOGS_DIR, 'runs.jsonl'),
    JSON.stringify(record) + '\n',
    'utf8',
  );

  // Human-readable summary line
  const u = entry.totalUsage ?? {};
  const summary = [
    `[${timestamp}]`,
    entry.testName ?? 'run',
    `driver=${entry.driver ?? '?'}`,
    `steps=${entry.steps}`,
    entry.passed === true  ? 'PASS' :
    entry.passed === false ? 'FAIL' : 'N/A',
    `in=${u.inputTokens ?? 0}tok`,
    u.cachedTokens ? `(${u.cachedTokens} cached)` : '',
    `out=${u.outputTokens ?? 0}tok`,
    `cost=${formatCost(u.totalCost ?? 0)}`,
    `${Math.round((entry.durationMs ?? 0) / 1000)}s`,
    entry.error ? `ERR: ${entry.error}` : '',
  ].filter(Boolean).join('  ');

  appendFileSync(join(LOGS_DIR, 'runs-summary.txt'), summary + '\n', 'utf8');
  return record;
}
