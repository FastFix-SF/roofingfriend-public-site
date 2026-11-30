/**
 * Decide whether a successful portfolio fetch should apply its view to React state.
 * A newer generation that fails silently must not void an older in-flight success.
 */
export function shouldApplyPortfolioSuccess(
  generation: number,
  lastAppliedSuccessGeneration: number
): boolean {
  return generation >= lastAppliedSuccessGeneration;
}

export function nextAppliedSuccessGeneration(
  generation: number,
  lastAppliedSuccessGeneration: number
): number {
  return Math.max(lastAppliedSuccessGeneration, generation);
}