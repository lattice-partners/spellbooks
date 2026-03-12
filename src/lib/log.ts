/**
 * Emit lightweight progress logs to stderr so output data remains machine-friendly.
 */
export function logStep(scope: string, message: string): void {
  console.error(`[spellbook:${scope}] ${message}`);
}
