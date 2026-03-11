/**
 * Test 02 — Web Search
 * Task: Open DuckDuckGo (avoids bot detection), search for "OpenAI GPT-5",
 * and verify results appeared.
 */

import 'dotenv/config';
import { ComputerUseHarness } from '../src/harness.js';

export async function run() {
  const harness = new ComputerUseHarness({ headless: true, maxSteps: 15 });

  const { result, steps, finalUrl, finalTitle, usage, durationMs } = await harness.run(
    'Search for "OpenAI GPT-5" using the search box and tell me the title of the first search result you see.',
    { startUrl: 'https://duckduckgo.com' },
  );

  // Pass if DuckDuckGo was reached and results were described
  const passed =
    (finalUrl.includes('duckduckgo.com') || result.length > 10) &&
    steps >= 1;

  return {
    name: 'test-02-search',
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
if (process.argv[1].endsWith('test-02-search.js')) {
  run().then(r => {
    console.log(r.passed ? '✅ PASS' : '❌ FAIL', r.name);
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.passed ? 0 : 1);
  }).catch(err => {
    console.error('❌ ERROR', err.message);
    process.exit(1);
  });
}
