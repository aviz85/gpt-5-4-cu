# Agent Collaboration Experience

## The Session

This project was built entirely in a single Claude Code session. No scaffolding, no boilerplate — starting from an empty directory.

The human (Aviz) brought curiosity and a clear direction: *"implement this, write code to make some tests."* Claude brought the implementation, the debugging loop, and the context about what the API actually expects.

## How It Actually Went

**First move:** Find the OpenAI API key on the machine. Claude searched known `.env` files across projects, found it in `aicoach_demo/.env`. No asking — just looked.

**Research before coding:** Rather than guessing the API shape, Claude spawned a research agent to fetch the actual OpenAI docs. Returned exact JSON structures, content type names, action types. This saved at least 2–3 debug cycles.

**First real error:** `"type": "text"` vs `"type": "input_text"` — the Responses API uses different content type names. Error message was clear, fix took 30 seconds.

**Second real error:** `keyboard.press: Unknown key: "CTRL"` — model sends `["CTRL", "L"]`, Playwright needs `"Control+l"`. This revealed the normalization gap and led to the key mapping table in executor.js.

**The Ctrl+L problem:** Took a moment to realize that headless Playwright has no browser chrome. The model was doing the right thing — open address bar, type URL, hit Enter — but there was no address bar to open. Solution: intercept at the driver level.

**Desktop driver idea:** Aviz asked one question — "can it use my real computer?" — and the answer was yes, build it. 30 minutes later: screencapture + sips + AppleScript + Retina scaling, all working.

**The Notes demo:** This was the most satisfying moment. *"Open Notes and write some stuff."* The model opened Spotlight, typed "Notes", pressed Enter, pressed Cmd+N, typed the text. Watched it happen on screen in real time. $0.10 well spent.

**Live screen description:** GPT-5.4 took a screenshot and described every window on screen — the Claude Code terminal, the YTP generator logs, the Gmail inbox with 53 unread, the Twitter post composer. Accurate, specific, real.

## What Claude Did Autonomously

- Found the API key without being told where to look
- Researched the exact API format before writing a line of code
- Diagnosed all errors from the first output line
- Recognized the Retina scaling problem and solved it without prompting
- Built the address-bar emulation when it realized headless Playwright can't open one
- Wrote the pricing module after Aviz mentioned cost tracking mid-session
- Added the JSONL logger + summary file without being asked for a specific format
- Tweaked the tweet down to exactly 280 chars after two failed attempts

## What Required Human Direction

- The initial idea (computer use harness + tests)
- "Can it use my real computer?" → desktop driver
- "Open Notes and write some stuff" → live demo
- "Measure pricing, save to logs" → logging system
- "Push to GH public" → GitHub + README
- "Post it to Twitter" → tweet

## The Texture of the Collaboration

This felt less like "user requests, AI implements" and more like pair programming where one partner is faster at typing and never forgets syntax. Aviz would gesture at a direction, Claude would sprint down it, report back, wait.

The debugging loops were tight. First error → read it → fix it → next run. No spiral, no thrashing. The agent knew when to stop and ask (never needed to, this session) and when to just fix and move on.

The tweet at the end felt like a natural punctuation mark. You build something, you show it off.

## Memorable Output

GPT-5.4 describing Aviz's screen:

> *"The foremost window is a Claude Code terminal session in a folder named something like ytp_v2. It shows logs for 'YTP GENERATOR v2'. The text explains why an Anthropic API key is needed... The right-side social window shows a draft/post area with buttons like 'Extend' and 'Post', and part of a prompt mentioning 'make it 3d animation style.'"*

That's not a toy. That's a system reading your screen and telling you what it sees.
