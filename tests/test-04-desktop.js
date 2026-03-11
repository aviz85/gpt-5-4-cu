/**
 * Test 04 — Real Desktop (macOS)
 *
 * ⚠️  This test controls your REAL screen.
 *     Grant Accessibility access: System Settings → Privacy & Security → Accessibility
 *
 * Task: Take a screenshot of the real screen and describe what's visible.
 * Safe — read-only, no clicks, no typing.
 */

import 'dotenv/config';
import { ComputerUseHarness } from '../src/harness.js';

export async function run() {
  const harness = new ComputerUseHarness({
    driver: 'desktop',
    maxSteps: 5,
  });

  const { result, steps, usage, durationMs } = await harness.run(
    'Look at the current screen and tell me: what applications or windows are visible? ' +
    'What is the main content on screen right now? Be specific.',
  );

  // Pass if the model returned a meaningful description (> 20 chars)
  const passed = result.length > 20;

  return {
    name: 'test-04-desktop',
    passed,
    steps,
    result,
    usage,
    durationMs,
  };
}

// Run standalone
if (process.argv[1].endsWith('test-04-desktop.js')) {
  run().then(r => {
    console.log(r.passed ? '✅ PASS' : '❌ FAIL', r.name);
    console.log(`Steps: ${r.steps}`);
    console.log(`Result:\n${r.result}`);
    process.exit(r.passed ? 0 : 1);
  }).catch(err => {
    console.error('❌ ERROR', err.message);
    process.exit(1);
  });
}
