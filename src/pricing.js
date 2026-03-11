/**
 * GPT-5.4 Pricing (as of March 2026)
 * Source: https://openai.com/api/pricing/
 *
 * Standard (≤ 272K context tokens per session):
 *   Input:         $2.50  / 1M tokens
 *   Cached input:  $1.25  / 1M tokens  (50% off, applied automatically)
 *   Output:        $15.00 / 1M tokens
 *
 * High-context (> 272K tokens):
 *   Input:         $5.00  / 1M tokens
 *   Output:        $22.50 / 1M tokens
 */

export const PRICING = {
  standard: {
    input:        2.50  / 1_000_000,   // $ per token
    cachedInput:  1.25  / 1_000_000,
    output:       15.00 / 1_000_000,
  },
  highContext: {
    input:        5.00  / 1_000_000,
    output:       22.50 / 1_000_000,
  },
  HIGH_CONTEXT_THRESHOLD: 272_000,  // tokens
};

/**
 * Calculate cost from a response's usage object.
 * @param {object} usage - { input_tokens, output_tokens, input_tokens_details? }
 * @param {number} totalContextTokens - cumulative tokens in session (for tier detection)
 */
export function calcCost(usage, totalContextTokens = 0) {
  const tier = totalContextTokens > PRICING.HIGH_CONTEXT_THRESHOLD
    ? PRICING.highContext
    : PRICING.standard;

  const cachedTokens = usage?.input_tokens_details?.cached_tokens ?? 0;
  const uncachedInput = (usage?.input_tokens ?? 0) - cachedTokens;
  const outputTokens  = usage?.output_tokens ?? 0;

  const inputCost  = uncachedInput * tier.input
    + cachedTokens * (PRICING.standard.cachedInput); // cache discount applies in standard tier
  const outputCost = outputTokens * tier.output;
  const totalCost  = inputCost + outputCost;

  return {
    inputTokens:  usage?.input_tokens ?? 0,
    cachedTokens,
    outputTokens,
    inputCost,
    outputCost,
    totalCost,
    tier: totalContextTokens > PRICING.HIGH_CONTEXT_THRESHOLD ? 'high-context' : 'standard',
  };
}

/** Format a cost as a dollar string, e.g. "$0.0042" */
export function formatCost(usd) {
  if (usd < 0.001) return `$${(usd * 1000).toFixed(4)}m`; // millicents display
  return `$${usd.toFixed(4)}`;
}
