/**
 * macOS Desktop driver for GPT-5.4 computer use.
 *
 * Uses:
 *   - screencapture  → screenshots (full Retina, then resized to logical px)
 *   - osascript      → mouse clicks, keyboard input
 *   - sips           → resize PNG to logical resolution
 *
 * Coordinates: the model receives screenshots at LOGICAL resolution,
 * so its returned (x, y) values map directly to AppleScript screen coords.
 * No manual scaling needed.
 *
 * ⚠️  SAFETY: Requires Accessibility access for your terminal app.
 *     System Settings → Privacy & Security → Accessibility → enable Terminal/iTerm2.
 */

import { execSync, execFileSync } from 'child_process';
import { readFileSync, unlinkSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

function getLogicalSize() {
  try {
    const out = execSync(
      `osascript -e 'tell application "Finder" to get bounds of window of desktop'`,
    ).toString().trim(); // "0, 0, 1512, 982"
    const parts = out.split(',').map(s => parseInt(s.trim()));
    return { width: parts[2], height: parts[3] };
  } catch {
    return { width: 1512, height: 982 }; // safe fallback
  }
}

const LOGICAL = getLogicalSize();

/** AppleScript key code map for special keys */
const KEY_CODES = {
  enter: 36, return: 36,
  escape: 53, esc: 53,
  delete: 51, backspace: 51,
  tab: 48,
  space: 49,
  arrowup: 126, up: 126,
  arrowdown: 125, down: 125,
  arrowleft: 123, left: 123,
  arrowright: 124, right: 124,
  home: 115, end: 119,
  pageup: 116, pagedown: 121,
  f1: 122, f2: 120, f3: 99, f4: 118, f5: 96, f6: 97,
};

const MODIFIER_MAP = {
  control: 'control down', ctrl: 'control down',
  shift: 'shift down',
  alt: 'option down', option: 'option down',
  meta: 'command down', cmd: 'command down', command: 'command down',
};

function osascript(script) {
  return execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`).toString().trim();
}

export class Desktop {
  constructor() {
    // Address bar emulation (same as Browser — for Ctrl+L in apps)
    this._addressBarMode = false;
    this._pendingUrl = '';
  }

  /** Returns base64-encoded PNG at logical resolution (no data: prefix). */
  async screenshot() {
    const path = join(tmpdir(), `cu_${Date.now()}.png`);
    try {
      execSync(`screencapture -x -t png "${path}"`);
      // Resize from Retina (physical) → logical resolution so model coords match
      execSync(`sips -z ${LOGICAL.height} ${LOGICAL.width} "${path}" --out "${path}"`, {
        stdio: 'pipe',
      });
      const buf = readFileSync(path);
      return buf.toString('base64');
    } finally {
      if (existsSync(path)) unlinkSync(path);
    }
  }

  async navigate(url) {
    // Open URL in default browser
    execSync(`open "${url}"`);
    await this.wait(2000);
  }

  async click(x, y, button = 'left') {
    if (button === 'right') {
      osascript(`
        tell application "System Events"
          set mousePos to {${Math.round(x)}, ${Math.round(y)}}
          click at mousePos
        end tell
      `);
      // Right-click via key combo won't work easily; just left-click for now
    }
    osascript(`
      tell application "System Events"
        click at {${Math.round(x)}, ${Math.round(y)}}
      end tell
    `);
  }

  async doubleClick(x, y) {
    osascript(`
      tell application "System Events"
        double click at {${Math.round(x)}, ${Math.round(y)}}
      end tell
    `);
  }

  async move(x, y) {
    osascript(`
      tell application "System Events"
        set the mouse position to {${Math.round(x)}, ${Math.round(y)}}
      end tell
    `);
  }

  async drag(startX, startY, endX, endY) {
    osascript(`
      tell application "System Events"
        drag at {${Math.round(startX)}, ${Math.round(startY)}} to {${Math.round(endX)}, ${Math.round(endY)}}
      end tell
    `);
  }

  async scroll(x, y, scrollX = 0, scrollY = 0) {
    // Positive scrollY = scroll down, negative = scroll up
    const clicks = Math.round(scrollY / 100) || (scrollY < 0 ? -3 : 3);
    const dir = scrollY < 0 ? 'up' : 'down';
    osascript(`
      tell application "System Events"
        scroll ${dir} at {${Math.round(x)}, ${Math.round(y)}} by ${Math.abs(clicks)}
      end tell
    `);
  }

  async type(text) {
    if (this._addressBarMode) {
      this._pendingUrl += text;
      return;
    }
    // AppleScript keystroke handles most text; escape backslash and quotes
    const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    osascript(`
      tell application "System Events"
        keystroke "${escaped}"
      end tell
    `);
  }

  async keypress(keys) {
    // Intercept address-bar patterns
    if (keys === 'Control+l' || keys === 'Control+L' || keys === 'Meta+l') {
      this._addressBarMode = true;
      this._pendingUrl = '';
      return;
    }
    if ((keys === 'Enter' || keys === 'Return') && this._addressBarMode && this._pendingUrl) {
      const url = this._pendingUrl.trim();
      this._addressBarMode = false;
      this._pendingUrl = '';
      await this.navigate(url.startsWith('http') || url.startsWith('data:') ? url : `https://${url}`);
      return;
    }
    if (keys === 'Escape' && this._addressBarMode) {
      this._addressBarMode = false;
      this._pendingUrl = '';
      return;
    }

    // Parse chord like "Control+l" or just "Enter"
    const parts = keys.split('+');
    const mainKey = parts[parts.length - 1];
    const modifiers = parts.slice(0, -1).map(m => MODIFIER_MAP[m.toLowerCase()]).filter(Boolean);

    const keyCodeVal = KEY_CODES[mainKey.toLowerCase()];
    const modStr = modifiers.length ? `using {${modifiers.join(', ')}}` : '';

    if (keyCodeVal !== undefined) {
      osascript(`
        tell application "System Events"
          key code ${keyCodeVal} ${modStr}
        end tell
      `);
    } else {
      // Single character or named key as keystroke
      osascript(`
        tell application "System Events"
          keystroke "${mainKey}" ${modStr}
        end tell
      `);
    }
  }

  async wait(ms = 1000) {
    await new Promise(r => setTimeout(r, ms));
  }

  async getTitle() {
    try {
      return execSync(`osascript -e 'tell application "System Events" to get name of first process whose frontmost is true'`).toString().trim();
    } catch {
      return 'Desktop';
    }
  }

  async getUrl() {
    return 'desktop://';
  }

  async close() {
    // Nothing to close — real desktop stays open
  }
}
