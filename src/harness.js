/**
 * GPT-5.4 Computer Use Harness
 *
 * Implements the screenshot → action → updated-screenshot loop
 * using the OpenAI Responses API with the built-in `computer` tool.
 *
 * Supports two drivers:
 *   - 'browser' (default) — sandboxed Playwright Chromium
 *   - 'desktop'           — real macOS desktop via screencapture + AppleScript
 *
 * Flow:
 *   1. Send task to gpt-5.4
 *   2. Receive computer_call with actions[]
 *   3. Execute actions via driver
 *   4. Take updated screenshot, send as computer_call_output
 *   5. Repeat until no computer_call in response (task done)
 */

import 'dotenv/config';
import { Browser } from './browser.js';
import { Desktop } from './desktop.js';
import { executeAction } from './executor.js';
import { calcCost, formatCost } from './pricing.js';
import { logRun } from './logger.js';

const OPENAI_API_URL = 'https://api.openai.com/v1/responses';
const MODEL = 'gpt-5.4';

export class ComputerUseHarness {
  /**
   * @param {object} options
   * @param {'browser'|'desktop'} options.driver   - 'browser' (default) or 'desktop' (real Mac)
   * @param {number}  options.maxSteps             - Max agentic steps (default: 30)
   * @param {boolean} options.headless             - Browser-only: headless mode (default: true)
   * @param {boolean} options.verbose              - Log each step (default: true)
   * @param {string}  options.apiKey               - Override OPENAI_API_KEY env var
   */
  constructor(options = {}) {
    this.maxSteps = options.maxSteps ?? 30;
    this.headless = options.headless ?? true;
    this.verbose = options.verbose ?? true;
    this.apiKey = options.apiKey ?? process.env.OPENAI_API_KEY;
    this.driverType = options.driver ?? 'browser';
    if (!this.apiKey) throw new Error('OPENAI_API_KEY is required');

    this.driver = this.driverType === 'desktop' ? new Desktop() : new Browser();
  }

  log(...args) {
    if (this.verbose) console.log('[harness]', ...args);
  }

  /** Call the OpenAI Responses API. */
  async callAPI(body) {
    const res = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OpenAI API ${res.status}: ${err}`);
    }

    return res.json();
  }

  /** Build a computer_call_output item from a base64 screenshot. */
  buildScreenshotOutput(callId, base64) {
    return {
      type: 'computer_call_output',
      call_id: callId,
      output: {
        type: 'computer_screenshot',
        image_url: `data:image/png;base64,${base64}`,
        detail: 'original',
      },
    };
  }

  /**
   * Run a task using GPT-5.4 computer use.
   *
   * @param {string} task         - Natural language task description
   * @param {object} opts
   * @param {string} opts.startUrl - Pre-navigate to this URL before starting
   *                                 (browser driver: Playwright navigate)
   *                                 (desktop driver: opens in default browser)
   * @returns {{ result: string, steps: number, finalUrl: string, finalTitle: string }}
   */
  async run(task, { startUrl } = {}) {
    // Launch (browser only — desktop needs no launch)
    if (this.driverType === 'browser') {
      await this.driver.launch({ headless: this.headless });
    }

    this.log(`Driver: ${this.driverType}`);
    this.log(`Starting task: "${task}"`);

    if (startUrl) {
      this.log(`Pre-navigating to: ${startUrl}`);
      await this.driver.navigate(startUrl);
      await this.driver.wait(1000);
    }

    // Token + cost accumulators
    const usage = { inputTokens: 0, cachedTokens: 0, outputTokens: 0,
                    inputCost: 0, outputCost: 0, totalCost: 0 };
    const startMs = Date.now();

    const trackUsage = (response) => {
      if (!response.usage) return;
      const cost = calcCost(response.usage, usage.inputTokens + usage.outputTokens);
      usage.inputTokens  += cost.inputTokens;
      usage.cachedTokens += cost.cachedTokens;
      usage.outputTokens += cost.outputTokens;
      usage.inputCost    += cost.inputCost;
      usage.outputCost   += cost.outputCost;
      usage.totalCost    += cost.totalCost;
      this.log(`  💰 step cost: in=${cost.inputTokens} out=${cost.outputTokens} ${formatCost(cost.totalCost)} | running total: ${formatCost(usage.totalCost)}`);
    };

    try {
      let response = await this.callAPI({
        model: MODEL,
        tools: [{ type: 'computer' }],
        input: task,
      });
      trackUsage(response);

      let steps = 0;

      while (steps < this.maxSteps) {
        const computerCall = response.output?.find(o => o.type === 'computer_call');

        if (!computerCall) {
          const result = response.output_text ?? this._extractText(response.output);
          const durationMs = Date.now() - startMs;
          this.log(`Done in ${steps} steps | total cost: ${formatCost(usage.totalCost)} (in=${usage.inputTokens} out=${usage.outputTokens} cached=${usage.cachedTokens})`);
          this.log(`Result: ${result}`);
          return {
            result,
            steps,
            finalUrl:   await this.driver.getUrl(),
            finalTitle: await this.driver.getTitle(),
            usage,
            durationMs,
          };
        }

        steps++;
        this.log(`Step ${steps}: ${computerCall.actions?.length ?? 0} actions`);

        for (const action of computerCall.actions ?? []) {
          this.log(`  → ${action.type}`, JSON.stringify(action));
          await executeAction(this.driver, action);
          if (['click', 'keypress', 'navigate', 'double_click'].includes(action.type)) {
            await this.driver.wait(600);
          }
        }

        const screenshot = await this.driver.screenshot();

        response = await this.callAPI({
          model: MODEL,
          tools: [{ type: 'computer' }],
          previous_response_id: response.id,
          input: [this.buildScreenshotOutput(computerCall.call_id, screenshot)],
        });
        trackUsage(response);
      }

      throw new Error(`Max steps (${this.maxSteps}) exceeded without completion`);
    } finally {
      await this.driver.close();
    }
  }

  _extractText(output) {
    if (!Array.isArray(output)) return '';
    for (const item of output) {
      if (item.type === 'message') {
        const content = item.content ?? [];
        const textPart = content.find(c => c.type === 'output_text' || c.type === 'text');
        if (textPart) return textPart.text ?? '';
      }
    }
    return '';
  }
}
