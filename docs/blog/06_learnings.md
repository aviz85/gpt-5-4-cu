# Learnings & Gotchas

## API Discoveries

### 1. Content types are not what you expect
The Responses API uses different type names than Chat Completions:

| Wrong (Chat Completions) | Right (Responses API) |
|--------------------------|----------------------|
| `"type": "text"` | `"type": "input_text"` |
| `"type": "image_url"` | `"type": "input_image"` |

This caused the first 400 error and took one iteration to diagnose.

### 2. `input` can be a plain string
For the first turn, `input: "Your task"` works directly — no need to wrap in messages array. Simpler and cleaner.

### 3. `previous_response_id` replaces re-sending history
Instead of building a growing messages array (Chat Completions style), just pass `previous_response_id: response.id`. The API handles context internally.

### 4. Screenshot detail matters
`"detail": "original"` preserves full resolution for accurate coordinates. Using `"detail": "low"` would be cheaper but the model's click coordinates would be less precise.

## Platform Gotchas

### 5. Headless Playwright has no browser chrome
The model sends `Ctrl+L` to "open address bar" — but Playwright's headless page has no address bar UI. `keyboard.press("Control+l")` does nothing.

**Fix:** Intercept the key sequence in `browser.js`:
- `Ctrl+L` → set address-bar mode
- `type(url)` → buffer the URL
- `Enter` → call `page.goto(url)`

### 6. Retina displays double everything
`screencapture` on a 2× Retina Mac gives 3024×1964 pixels for a 1512×982 logical screen. AppleScript uses logical coordinates. If you send the 2× screenshot to the model, it clicks at 2× coordinates → misses by 50%.

**Fix:** `sips -z 982 1512 screenshot.png` resizes before sending. Model gets logical-resolution image → returns logical coords → AppleScript hits the right spot.

### 7. Key names are inconsistent
Model sends `["CTRL", "L"]` as an array. Playwright needs `"Control+l"` as a string. AppleScript needs `keystroke "l" using control down`.

**Fix:** `executor.js` normalizes before dispatching to the driver:
```
["CTRL", "L"]  →  "Control+l"  →  browser.keypress("Control+l")
```

### 8. `data:` URLs get mangled
When the model tried to navigate to a `data:text/html,...` URL, the address-bar emulator prepended `https://` → invalid URL crash.

**Fix:** Check URL scheme before prepending: `data:`, `file:`, `about:` URLs pass through unchanged.

## Model Behavior Observations

### 9. Model answers from training for famous sites
For `example.com`, the model sometimes skips actually navigating and just answers "Example Domain" from training data. The finalUrl stays `about:blank`.

**Implication:** Tests for well-known sites may pass even without real navigation. For meaningful tests, use localhost or dynamic content the model can't know.

### 10. Model is polite about failures
When DuckDuckGo showed a CAPTCHA, the model said: *"I'm blocked by a CAPTCHA, so I can't reliably see the search results."* It didn't hallucinate results — it was honest about what it could see. On the next run it got through.

### 11. The model is good at spatial reasoning
Clicking on form fields at the right coordinates, even with different layouts across runs, was accurate. The model correctly identified inputs by label text in the screenshot, not just by position.

### 12. Steps don't always equal API calls
The model sometimes batches multiple actions in one `computer_call` (e.g., click + type + Enter all at once). This is more efficient than one action per step.

## Cost Learnings

### 13. Screenshots are the main cost driver
~85% of input tokens come from screenshots. If you want to reduce cost:
- Reduce screenshot resolution before sending
- Use `startUrl` to skip navigation steps (saves 1–2 steps)
- Keep tasks tight and specific

### 14. Caching kicks in fast
The system prompt + tool definition (~1,800 tokens) gets cached after the first call. In a session with multiple back-to-back tests, this gives ~50% discount on those tokens.

### 15. Desktop tasks cost more than browser tasks
Desktop screenshots are 1512×982 = ~2,600 tokens vs browser 1280×800 = ~1,200 tokens. Plus desktop tasks tend to need more steps (app launch + navigate + interact).
