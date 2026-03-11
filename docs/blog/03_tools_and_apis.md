# Tools & APIs

## OpenAI Responses API

**Endpoint:** `POST https://api.openai.com/v1/responses`

The Responses API is OpenAI's unified surface for tool-augmented model calls. Unlike Chat Completions, it:
- Returns typed `output[]` items (message, computer_call, function_call, etc.)
- Uses `previous_response_id` for multi-turn chaining (no need to re-send history)
- Has built-in `computer` tool for GPT-5.4

**Model:** `gpt-5.4` — first mainline OpenAI model with native computer-use.

**Pricing (March 2026):**
| Tokens | Cost |
|--------|------|
| Input | $2.50 / 1M |
| Cached input | $1.25 / 1M |
| Output | $15.00 / 1M |
| High-context (>272K) input | $5.00 / 1M |
| High-context output | $22.50 / 1M |

## Playwright

**Package:** `playwright@^1.58.2`

Used for the `browser` driver. Provides:
- Headless Chromium launch
- `page.screenshot()` → Buffer → base64
- `page.mouse.click/move/wheel/dblclick`
- `page.keyboard.type/press`
- `page.goto()` for navigation

**Why Playwright over raw Chrome:** Built-in screenshot, clean API, easy headless mode, no WebDriver protocol overhead.

## macOS Native Tools (Desktop Driver)

| Tool | Command | Purpose |
|------|---------|---------|
| `screencapture` | `screencapture -x -t png file.png` | Full screen screenshot (no UI sound) |
| `sips` | `sips -z h w file.png` | Resize PNG to logical resolution |
| `osascript` | `osascript -e '...'` | Execute AppleScript for UI control |

**AppleScript actions used:**
```applescript
-- Click
tell application "System Events" to click at {x, y}

-- Double click
tell application "System Events" to double click at {x, y}

-- Type text
tell application "System Events" to keystroke "hello world"

-- Key press (with modifier)
tell application "System Events" to keystroke "l" using control down

-- Key code (special keys)
tell application "System Events" to key code 36  -- Enter

-- Scroll
tell application "System Events" to scroll down at {x, y} by 3
```

## Node.js Built-ins Used

- `fetch` — HTTP calls to OpenAI API (no SDK dependency)
- `child_process.execSync` — run shell commands (screencapture, sips, osascript)
- `fs` — read screenshot PNG, write log files
- `http` — local test server for form test
- `os.tmpdir()` — temp directory for screenshots

## dotenv

**Package:** `dotenv@^16.4.7`

Loads `OPENAI_API_KEY` from `.env` file. Used with `import 'dotenv/config'`.
