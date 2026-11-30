import { describe, it, expect } from "vitest";
import { shouldEndPortfolioLoading } from "@/lib/portfolioLoad";
import {
  nextAppliedSuccessGeneration,
  shouldApplyPortfolioSuccess,
} from "@/lib/portfolioLoadCoordinator";

describe("portfolio load race (mirrors Portfolio.tsx)", () => {
  it("clears skeleton when first load succeeds after silent refetch started", () => {
    let fetchGeneration = 0;
    let loadingOwnerGeneration = 0;
    let lastAppliedSuccessGeneration = 0;
    let loading = false;

    const g1 = ++fetchGeneration;
    loadingOwnerGeneration = g1;
    loading = true;

    ++fetchGeneration; // silent g2 in flight

    expect(
      shouldEndPortfolioLoading(g1, loadingOwnerGeneration, fetchGeneration, {
        silent: false,
      })
    ).toBe(true);

    if (shouldApplyPortfolioSuccess(g1, lastAppliedSuccessGeneration)) {
      lastAppliedSuccessGeneration = nextAppliedSuccessGeneration(
        g1,
        lastAppliedSuccessGeneration
      );
    }

    if (
      shouldEndPortfolioLoading(g1, loadingOwnerGeneration, fetchGeneration, {
        silent: false,
      })
    ) {
      loading = false;
    }
    expect(loading).toBe(false);
    expect(lastAppliedSuccessGeneration).toBe(1);
  });

  it("keeps skeleton until owner finishes when silent refetch fails in flight", () => {
    let fetchGeneration = 0;
    let loadingOwnerGeneration = 0;
    let loading = true;

    const g1 = ++fetchGeneration;
    loadingOwnerGeneration = g1;

    const g2 = ++fetchGeneration;

    expect(
      shouldEndPortfolioLoading(g2, loadingOwnerGeneration, fetchGeneration, {
        silent: true,
      })
    ).toBe(false);
    expect(loading).toBe(true);

    expect(
      shouldEndPortfolioLoading(g1, loadingOwnerGeneration, fetchGeneration, {
        silent: false,
      })
    ).toBe(true);
    loading = false;
    expect(loading).toBe(false);
  });
});