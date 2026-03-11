# Automation Created

## Files Built

```
gpt-5-4-cu/
├── src/
│   ├── harness.js      Core agentic loop — Responses API + driver routing
│   ├── browser.js      Playwright browser driver + address-bar emulation
│   ├── desktop.js      macOS desktop driver — screencapture + AppleScript
│   ├── executor.js     Routes computer_call actions to driver methods
│   ├── pricing.js      GPT-5.4 token pricing calculator
│   └── logger.js       JSONL + human-readable run logger
├── tests/
│   ├── run-all.js            Test runner with cost summary
│   ├── test-01-navigate.js   Navigate to URL via keyboard
│   ├── test-02-search.js     Search DuckDuckGo, read first result
│   ├── test-03-form.js       Fill Name+Email form, submit, verify
│   └── test-04-desktop.js   Real screen description
├── logs/
│   ├── runs.jsonl            Machine-readable run history
│   └── runs-summary.txt      Human-readable cost table
├── .env                      API key (gitignored)
├── .env.example              Template
└── package.json
```

## Core Class: `ComputerUseHarness`

```js
const h = new ComputerUseHarness({
  driver: 'browser',   // or 'desktop'
  headless: true,      // browser only
  maxSteps: 30,
  verbose: true,
});

const { result, steps, usage, durationMs } = await h.run(
  'Your task here',
  { startUrl: 'https://example.com' }  // optional
);
```

## Test Suite

Run all browser tests:
```bash
npm test
```

Run including real desktop:
```bash
npm test -- --desktop
```

Run a single test:
```bash
npm run test:navigate
npm run test:search
npm run test:form
node tests/test-04-desktop.js
```

## Logging

Every run appended to `logs/`:

**runs.jsonl** (machine-readable):
```json
{"timestamp":"2026-03-11T02:51:50Z","testName":"test-01-navigate","driver":"browser","steps":2,"passed":true,"totalUsage":{"inputTokens":6207,"cachedTokens":1792,"outputTokens":84,"totalCost":0.0145},"durationMs":13000}
```

**runs-summary.txt** (human-readable):
```
[2026-03-11T02:51:50.546Z]  test-01-navigate  driver=browser  steps=2  PASS  in=6207tok  (1792 cached)  out=84tok  cost=$0.0145  13s
[2026-03-11T02:52:06.528Z]  test-02-search  driver=browser  steps=3  PASS  in=10812tok  (1792 cached)  out=119tok  cost=$0.0266  16s
[2026-03-11T02:52:14.654Z]  test-03-form  driver=browser  steps=2  PASS  in=6315tok  out=124tok  cost=$0.0176  8s
```

## What Was Automated

1. **API harness** — no SDK needed, raw fetch, handles the full multi-turn loop
2. **Key normalization** — model sends `["CTRL","L"]`, harness maps to `"Control+l"`
3. **Address bar emulation** — intercepts Ctrl+L + type + Enter → real navigation
4. **Retina scaling** — resizes screenshots from 2× physical to logical px automatically
5. **Cost tracking** — per-step and cumulative cost logged inline
6. **Test runner** — sequential execution with pass/fail + cost summary
