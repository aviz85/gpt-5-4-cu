# Results & Cost Breakdown

## Test Suite Results

All 3 browser tests passing, desktop test passing.

| Test | Driver | Steps | Input Tokens | Cached | Output Tokens | Cost | Duration |
|------|--------|-------|-------------|--------|--------------|------|---------|
| Navigate example.com | browser | 2 | 6,207 | 1,792 | 84 | $0.0145 | 13s |
| DuckDuckGo search | browser | 3 | 10,812 | 1,792 | 119 | $0.0266 | 16s |
| Form fill & submit | browser | 2 | 6,315 | 0 | 124 | $0.0176 | 8s |
| **Browser suite total** | | **7** | **23,334** | **3,584** | **327** | **$0.0588** | **37s** |
| Open Notes + write text | desktop | 6 | ~45,000 | ~15,000 | ~400 | $0.10 | ~60s |

## Cost Analysis

### Why Is It Expensive?

**Screenshots dominate.** Each screenshot sent to GPT-5.4 costs ~1,200–2,600 input tokens.

- A 1280×800 PNG ≈ 1,200 tokens at `detail: "original"`
- A 1512×982 (desktop logical) PNG ≈ 2,600 tokens
- Every step requires one screenshot sent back

For a 3-step task:
- Step 0: initial request (text only) ~800 tok
- Step 1: screenshot ≈ 1,200 tok + response
- Step 2: screenshot ≈ 1,200 tok + response
- Step 3: screenshot ≈ 1,200 tok + final answer

That's ~4,500 input tokens minimum. At $2.50/1M = ~$0.011 per 3-step task just for input.

### Token Cache Savings

OpenAI automatically caches repeated context. When running back-to-back tests, the system prompt and tool definition (~1,800 tokens) get cached at $1.25/1M instead of $2.50/1M.

Session 2 showed 1,792 cached tokens per test = $0.002 savings each.

### Cost Per Task Type

| Task Complexity | Typical Steps | Estimated Cost |
|----------------|--------------|----------------|
| Read-only (describe screen) | 1–2 | $0.005–$0.015 |
| Simple navigation | 2–3 | $0.015–$0.030 |
| Search + read results | 3–5 | $0.025–$0.060 |
| Form fill + submit | 2–3 | $0.015–$0.030 |
| Multi-app desktop task | 5–10 | $0.060–$0.150 |

### Optimization Opportunities

1. **Lower resolution screenshots** — send at 50% size for tasks not needing pixel precision
2. **`detail: "low"`** — cheaper but less accurate coordinates
3. **Pre-navigate** — use `startUrl` to skip navigation steps
4. **maxSteps limit** — prevents runaway costs on failed tasks
5. **Cached context** — run tests in same session to maximize cache hits

## Qualitative Results

### What Worked Well
- ✅ Form interaction — clicks and types accurately based on screenshot coordinates
- ✅ Search — found search box, typed query, read results correctly
- ✅ Screen description — detailed, accurate identification of all windows and content
- ✅ App launch — Spotlight → app name → Enter worked perfectly
- ✅ Multi-step coherence — maintains context across 6 steps without losing track

### What Was Tricky
- ⚠️ Keyboard navigation (`Ctrl+L`) doesn't work in headless Playwright — required address-bar emulation
- ⚠️ CAPTCHAs — DuckDuckGo triggered a CAPTCHA in one run (model handled it gracefully, still found results on retry)
- ⚠️ Training data overlap — for well-known sites (example.com), model sometimes answers from training rather than actually navigating
- ⚠️ Desktop coordinate precision — on complex UIs, occasional off-by-a-few-pixels clicks

### vs. Alternatives

| Approach | Cost | Reliability | Setup |
|---------|------|------------|-------|
| GPT-5.4 computer use | $0.01–$0.10/task | High | Minutes |
| Playwright scripted | $0 | Very high (deterministic) | Hours per use case |
| Claude-in-Chrome MCP | $0.001–$0.01 | High | Moderate |
| Human doing it | Time cost | Perfect | None |

Computer use shines for **unstructured tasks** where you can't predict the UI. For known, repeatable flows — just write a Playwright script.
