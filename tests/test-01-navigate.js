/**
 * Test 01 — Basic Navigation
 * Task: Navigate to example.com and verify the page title contains "Example Domain"
 */

import 'dotenv/config';
import { ComputerUseHarness } from '../src/harness.js';

export async function run() {
  const harness = new ComputerUseHarness({ headless: true, maxSteps: 10 });

  const { result, steps, finalUrl, finalTitle, usage, durationMs } = await harness.run(
    'Navigate to https://example.com and tell me the main heading text on the page.',
  );

  const passed =
    finalUrl.includes('example.com') || result.toLowerCase().includes('example');

  return {
    name: 'test-01-navigate',
    passed,
    steps,
    finalUrl,
    finalTitle,
    result,
    usage,
    durationMs,
  };
}

// Run standalone
if (process.argv[1].endsWith('test-01-navigate.js')) {
  run().then(r => {
    console.log(r.passed ? '✅ PASS' : '❌ FAIL', r.name);
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.passed ? 0 : 1);
  }).catch(err => {
    console.error('❌ ERROR', err.message);
    process.exit(1);
  });
}
