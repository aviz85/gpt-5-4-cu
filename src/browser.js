/**
 * Playwright browser wrapper for GPT-5.4 computer use.
 * Provides screenshot capture and action execution in a sandboxed Chromium.
 */

import { chromium } from 'playwright';

export const VIEWPORT = { width: 1280, height: 800 };

export class Browser {
  constructor() {
    this.browser = null;
    this.context = null;
    this.page = null;
    // Address bar emulation: when model sends Ctrl+L → type URL → Enter
    this._addressBarMode = false;
    this._pendingUrl = '';
  }

  async launch({ headless = false } = {}) {
    this.browser = await chromium.launch({ headless });
    this.context = await this.browser.newContext({
      viewport: VIEWPORT,
      // Isolated: no storage, no extensions, no env inheritance
      storageState: undefined,
    });
    this.page = await this.context.newPage();
    // Start on a blank page
    await this.page.goto('about:blank');
  }

  /** Returns base64-encoded PNG string (no data: prefix). */
  async screenshot() {
    const buf = await this.page.screenshot({ type: 'png', fullPage: false });
    return buf.toString('base64');
  }

  async navigate(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  }

  async click(x, y, button = 'left') {
    await this.page.mouse.click(x, y, { button });
  }

  async doubleClick(x, y) {
    await this.page.mouse.dblclick(x, y);
  }

  async move(x, y) {
    await this.page.mouse.move(x, y);
  }

  async drag(startX, startY, endX, endY) {
    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    await this.page.mouse.move(endX, endY);
    await this.page.mouse.up();
  }

  async scroll(x, y, scrollX = 0, scrollY = 0) {
    await this.page.mouse.move(x, y);
    await this.page.mouse.wheel(scrollX, scrollY);
  }

  async type(text) {
    if (this._addressBarMode) {
      // Accumulate URL text
      this._pendingUrl += text;
      return;
    }
    await this.page.keyboard.type(text);
  }

  async keypress(keys) {
    // Intercept Ctrl+L (open address bar) — simulate address bar mode
    if (keys === 'Control+l' || keys === 'Control+L') {
      this._addressBarMode = true;
      this._pendingUrl = '';
      return;
    }
    // Intercept Enter when in address bar mode → navigate to typed URL
    if ((keys === 'Enter' || keys === 'Return') && this._addressBarMode && this._pendingUrl) {
      const url = this._pendingUrl.trim();
      this._addressBarMode = false;
      this._pendingUrl = '';
      // Preserve data:, file:, about: URLs; prepend https:// for bare URLs
      const nav = url.startsWith('http') || url.startsWith('data:') || url.startsWith('file:') || url.startsWith('about:')
        ? url : `https://${url}`;
      await this.navigate(nav);
      return;
    }
    // Escape cancels address bar mode
    if (keys === 'Escape' && this._addressBarMode) {
      this._addressBarMode = false;
      this._pendingUrl = '';
      return;
    }
    await this.page.keyboard.press(keys);
  }

  async wait(ms = 1000) {
    await this.page.waitForTimeout(ms);
  }

  async getTitle() {
    return this.page.title();
  }

  async getUrl() {
    return this.page.url();
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.page = null;
    }
  }
}
