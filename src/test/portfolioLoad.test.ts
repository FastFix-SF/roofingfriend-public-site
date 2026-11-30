import { describe, it, expect } from "vitest";
import { shouldClearPortfolioLoading } from "@/lib/portfolioLoad";

describe("portfolioLoad", () => {
  it("clears loading for the current generation even when the refetch was silent", () => {
    expect(shouldClearPortfolioLoading(2, 2)).toBe(true);
  });

  it("does not clear loading when a newer generation superseded this request", () => {
    expect(shouldClearPortfolioLoading(1, 2)).toBe(false);
  });

  it("models first-load tab return: silent gen 2 still owns loading", () => {
    const firstGen = 1;
    const silentGen = 2;
    expect(shouldClearPortfolioLoading(firstGen, silentGen)).toBe(false);
    expect(shouldClearPortfolioLoading(silentGen, silentGen)).toBe(true);
  });
});