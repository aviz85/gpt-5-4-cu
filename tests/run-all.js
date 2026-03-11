/**
 * Test runner — executes all tests sequentially and prints a summary.
 * Usage:
 *   node tests/run-all.js           # browser tests only (01-03)
 *   node tests/run-all.js --desktop # include desktop test (04)
 */

import { run as test01 } from './test-01-navigate.js';
import { run as test02 } from './test-02-search.js';
import { run as test03 } from './test-03-form.js';
import { run as test04 } from './test-04-desktop.js';
import { logRun } from '../src/logger.js';
import { formatCost } from '../src/pricing.js';

const includeDesktop = process.argv.includes('--desktop');

const tests = [
  { label: 'Navigate to example.com', name: 'test-01-navigate', fn: test01 },
  { label: 'DuckDuckGo search',       name: 'test-02-search',   fn: test02 },
  { label: 'Form fill & submit',      name: 'test-03-form',     fn: test03 },
  ...(includeDesktop
    ? [{ label: 'Real desktop (macOS)',   name: 'test-04-desktop', fn: test04 }]
    : []),
];

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(' GPT-5.4 Computer Use — Test Suite');
if (includeDesktop) console.log(' (including real desktop test)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

let passedCount = 0;
let failedCount = 0;
const suiteCost = { total: 0, inputTokens: 0, outputTokens: 0 };

for (const { label, name, fn } of tests) {
  console.log(`▶ ${label}`);
  const t0 = Date.now();
  try {
    const r = await fn();
    const durationMs = Date.now() - t0;
    const u = r.usage ?? {};

    logRun({
      testName: name,
      task: label,
      driver: r.driver ?? 'browser',
      steps: r.steps,
      passed: r.passed,
      result: r.result,
      totalUsage: u,
      durationMs,
    });

    suiteCost.total       += u.totalCost ?? 0;
    suiteCost.inputTokens += u.inputTokens ?? 0;
    suiteCost.outputTokens+= u.outputTokens ?? 0;

    const costStr = u.totalCost ? ` | ${formatCost(u.totalCost)}` : '';
    if (r.passed) {
      console.log(`  ✅ PASS  (${r.steps} steps${costStr})`);
      if (r.finalUrl) console.log(`  URL:    ${r.finalUrl}`);
      console.log(`  Result: ${r.result?.slice(0, 120)}`);
      passedCount++;
    } else {
      console.log(`  ❌ FAIL  (${r.steps} steps${costStr})`);
      if (r.finalUrl) console.log(`  URL:    ${r.finalUrl}`);
      console.log(`  Result: ${r.result?.slice(0, 120)}`);
      failedCount++;
    }
  } catch (err) {
    const durationMs = Date.now() - t0;
    logRun({ testName: name, task: label, driver: 'browser', steps: 0,
             passed: false, result: '', totalUsage: {}, durationMs, error: err.message });
    console.log(`  💥 ERROR: ${err.message}`);
    failedCount++;
  }
  console.log();
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(` Results: ${passedCount} passed, ${failedCount} failed`);
console.log(` Total cost: ${formatCost(suiteCost.total)} (in=${suiteCost.inputTokens} out=${suiteCost.outputTokens} tokens)`);
console.log(` Logs: logs/runs.jsonl  |  logs/runs-summary.txt`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

process.exit(failedCount > 0 ? 1 : 0);
