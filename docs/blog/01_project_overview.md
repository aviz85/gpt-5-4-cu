# GPT-5.4 Computer Use — Project Overview

## What Is This?

A working harness for OpenAI's GPT-5.4 computer use capability, built from scratch in a single session.

GPT-5.4 is the first mainline OpenAI model with native computer-use support. It works by:
1. Receiving a screenshot of the current screen
2. Deciding what action to take (click, type, scroll, keypress, etc.)
3. Returning a structured `computer_call` with `actions[]`
4. Your harness executes those actions and returns the updated screenshot
5. Repeat until the task is done

This project implements that loop for two environments:
- **Browser** — sandboxed Playwright Chromium (safe, headless)
- **Desktop** — real macOS control via `screencapture` + AppleScript

## What It Can Do

| Capability | Details |
|-----------|---------|
| Navigate websites | Ctrl+L → type URL → Enter (with address-bar emulation) |
| Search | Click search box, type query, read results |
| Fill forms | Click fields, type values, submit |
| Describe screen | Take screenshot, return natural language description |
| Open apps | Spotlight (Cmd+Space) → app name → Enter |
| Type in apps | Click target, type text |
| Real Mac control | Any action on the actual desktop |

## Live Demo Results

| Task | Steps | Cost | Result |
|------|-------|------|--------|
| Navigate to example.com | 2–3 | $0.015 | ✅ Correct heading |
| DuckDuckGo search | 3–5 | $0.027 | ✅ First result title |
| Fill & submit form | 2 | $0.018 | ✅ Submitted correctly |
| Open Notes + write text | 6 | $0.100 | ✅ Note appeared in app |

## Links

- **GitHub:** https://github.com/aviz85/gpt-5-4-cu
- **Tweet:** https://x.com/aviz85/status/2031566178494148750
- **OpenAI Docs:** https://developers.openai.com/api/docs/guides/tools-computer-use/
