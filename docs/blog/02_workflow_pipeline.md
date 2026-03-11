# Workflow & Pipeline

## The Core Loop

```
┌─────────────────────────────────────────────────────┐
│                   Your Task (string)                 │
└──────────────────────────┬──────────────────────────┘
                           │ POST /v1/responses
                           ▼
                    ┌─────────────┐
                    │  GPT-5.4    │
                    │  (decides)  │
                    └──────┬──────┘
                           │ computer_call { actions[] }
                           ▼
              ┌────────────────────────┐
              │  Harness executes      │
              │  • click(x, y)         │
              │  • type(text)          │
              │  • keypress(keys)      │
              │  • scroll(x,y,dx,dy)  │
              └────────────┬───────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Screenshot captured   │
              │  (base64 PNG)          │
              └────────────┬───────────┘
                           │ computer_call_output
                           ▼
                    ┌─────────────┐
                    │  GPT-5.4    │◄── loops until no computer_call
                    └─────────────┘
                           │ message (no computer_call)
                           ▼
                    ┌─────────────┐
                    │   Result    │
                    └─────────────┘
```

## API Shape

### Initial Request
```json
{
  "model": "gpt-5.4",
  "tools": [{ "type": "computer" }],
  "input": "Your task description here"
}
```

### Continued Request (each step)
```json
{
  "model": "gpt-5.4",
  "tools": [{ "type": "computer" }],
  "previous_response_id": "resp_xxx",
  "input": [{
    "type": "computer_call_output",
    "call_id": "call_001",
    "output": {
      "type": "computer_screenshot",
      "image_url": "data:image/png;base64,{base64}",
      "detail": "original"
    }
  }]
}
```

### Response with Actions
```json
{
  "id": "resp_xxx",
  "output": [{
    "type": "computer_call",
    "call_id": "call_001",
    "actions": [
      { "type": "screenshot" },
      { "type": "click", "x": 405, "y": 157, "button": "left" },
      { "type": "type", "text": "hello" },
      { "type": "keypress", "keys": ["ENTER"] }
    ]
  }]
}
```

## Driver Architecture

```
harness.js
    │
    ├── driver: 'browser'  →  browser.js  (Playwright Chromium)
    │                              │
    │                          headless Chromium
    │                          address-bar emulation
    │                          viewport: 1280×800
    │
    └── driver: 'desktop'  →  desktop.js  (macOS native)
                                   │
                               screencapture -x (PNG)
                               sips (resize to logical px)
                               osascript (click/type/keypress)
```

## Key Implementation Details

### Address Bar Emulation
Neither Playwright pages nor AppleScript have a real browser address bar. When GPT-5.4 sends `Ctrl+L → type URL → Enter`, the harness intercepts:

```
Ctrl+L      → set _addressBarMode = true
type(url)   → store url in _pendingUrl
Enter       → call navigate(_pendingUrl), clear state
```

### Key Name Normalization
Model sends `["CTRL", "L"]` — Playwright/AppleScript need `"Control+l"`:

```
CTRL   → Control
ENTER  → Enter
ESC    → Escape
["CTRL","L"] → "Control+l"  (chord join with +)
```

### Retina Display Handling (Desktop)
Mac screenshots are at 2× physical pixels. Logical screen = 1512×982, physical = 3024×1964.

Solution: resize screenshot to logical size with `sips` before sending to model. Model returns logical coordinates → AppleScript uses them directly.
