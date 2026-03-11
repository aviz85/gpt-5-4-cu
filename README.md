# GPT-5.4 Computer Use Harness

A working implementation of OpenAI's GPT-5.4 computer use via the Responses API.

## What it does

GPT-5.4 looks at screenshots and returns structured UI actions (click, type, scroll, keypress). This harness:
1. Sends a task to `gpt-5.4` with `tools: [{type: "computer"}]`
2. Receives `computer_call` with `actions[]`
3. Executes the actions (Playwright browser or real macOS desktop)
4. Takes a screenshot of the updated state
5. Sends it back as `computer_call_output` and repeats

## Setup

```bash
cp .env.example .env
# Add your OpenAI API key to .env

npm install
npx playwright install chromium
```

## Run tests

```bash
npm test                    # browser tests (01-03)
npm test -- --desktop       # + real Mac desktop test (04)
```

## Tests

| Test | What it does |
|------|-------------|
| `test-01-navigate` | Navigate to example.com via keyboard |
| `test-02-search` | Open DuckDuckGo, type a search, read results |
| `test-03-form` | Fill Name+Email fields, submit, verify result |
| `test-04-desktop` | Describe what's on your real macOS screen |

## Drivers

| Driver | How | Use for |
|--------|-----|---------|
| `browser` | Headless Playwright Chromium | Safe, sandboxed web tasks |
| `desktop` | macOS `screencapture` + AppleScript | Real computer control |

```js
import { ComputerUseHarness } from './src/harness.js';

// Browser (default)
const h = new ComputerUseHarness({ driver: 'browser', headless: true });

// Real desktop
const h = new ComputerUseHarness({ driver: 'desktop' });

const { result, usage } = await h.run('Open Google and search for X');
console.log(result, usage);
```

## Pricing (GPT-5.4 as of March 2026)

| | Cost |
|--|------|
| Input | $2.50 / 1M tokens |
| Cached input | $1.25 / 1M tokens |
| Output | $15.00 / 1M tokens |

A typical 3-step browser task costs ~$0.01–$0.06 (screenshots are token-heavy).
Logs saved to `logs/runs.jsonl` and `logs/runs-summary.txt`.

## Desktop requirements

For `driver: 'desktop'` — grant Accessibility access:
**System Settings → Privacy & Security → Accessibility → enable Terminal/iTerm2**

## Project structure

```
src/
  harness.js    # Main agentic loop (Responses API)
  browser.js    # Playwright driver + address-bar emulation
  desktop.js    # macOS driver (screencapture + AppleScript)
  executor.js   # Routes actions to driver methods
  pricing.js    # GPT-5.4 token pricing
  logger.js     # JSONL + summary log writer
tests/
  run-all.js           # Test runner
  test-01-navigate.js  # Navigate to URL
  test-02-search.js    # Search on DuckDuckGo
  test-03-form.js      # Fill and submit a form
  test-04-desktop.js   # Real desktop description
```
