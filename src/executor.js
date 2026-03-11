/**
 * Routes GPT-5.4 computer_call actions to Browser methods.
 */

// Map model key names → Playwright key names
const KEY_MAP = {
  CTRL: 'Control', CONTROL: 'Control',
  ALT: 'Alt',
  SHIFT: 'Shift',
  META: 'Meta', WIN: 'Meta', CMD: 'Meta', SUPER: 'Meta',
  RETURN: 'Enter', ENTER: 'Enter',
  ESC: 'Escape', ESCAPE: 'Escape',
  DEL: 'Delete', DELETE: 'Delete',
  BACKSPACE: 'Backspace',
  TAB: 'Tab',
  SPACE: 'Space',
  UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight',
  HOME: 'Home', END: 'End', PAGEUP: 'PageUp', PAGEDOWN: 'PageDown',
};

function normalizeKey(k) {
  return KEY_MAP[k.toUpperCase()] ?? k;
}

/** Normalize keys: string or array → Playwright chord string (e.g. "Control+l") */
function normalizeKeys(keys) {
  if (typeof keys === 'string') return normalizeKey(keys);
  if (Array.isArray(keys)) {
    if (keys.length === 1) return normalizeKey(keys[0]);
    // Chord: join with +
    return keys.map(normalizeKey).join('+');
  }
  return String(keys);
}

export async function executeAction(browser, action) {
  const { type } = action;

  switch (type) {
    case 'screenshot':
      // "screenshot" action = model wants to see current state.
      // We always return a screenshot after each turn; just skip execution.
      break;

    case 'click':
      await browser.click(action.x, action.y, action.button ?? 'left');
      break;

    case 'double_click':
      await browser.doubleClick(action.x, action.y);
      break;

    case 'move':
      await browser.move(action.x, action.y);
      break;

    case 'drag':
      await browser.drag(action.startX, action.startY, action.endX, action.endY);
      break;

    case 'scroll':
      await browser.scroll(
        action.x ?? 640,
        action.y ?? 400,
        action.scrollX ?? 0,
        action.scrollY ?? 0,
      );
      break;

    case 'type':
      await browser.type(action.text ?? '');
      break;

    case 'keypress': {
      const keys = action.keys ?? action.key ?? 'Enter';
      await browser.keypress(normalizeKeys(keys));
      break;
    }

    case 'navigate':
      await browser.navigate(action.url);
      break;

    case 'wait':
      await browser.wait(action.ms ?? 1000);
      break;

    default:
      console.warn(`[executor] Unknown action type: ${type}`, action);
  }
}
