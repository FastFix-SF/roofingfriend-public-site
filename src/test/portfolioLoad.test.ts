import { describe, it, expect } from "vitest";
import {
  portfolioListsEqual,
  portfolioProjectRowEqual,
  shouldClearPortfolioLoading,
  shouldEndPortfolioLoading,
} from "@/lib/portfolioLoad";
import {
  nextAppliedSuccessGeneration,
  shouldApplyPortfolioSuccess,
  shouldSurfacePortfolioLoadFailure,
} from "@/lib/portfolioLoadCoordinator";
import type { PortfolioProject } from "@/lib/portfolioTypes";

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

  it("ends loading when the owner finishes even if a newer silent generation exists", () => {
    expect(shouldEndPortfolioLoading(1, 1, 2)).toBe(true);
    expect(shouldEndPortfolioLoading(2, 1, 2, { silent: true })).toBe(false);
    expect(shouldEndPortfolioLoading(1, 1, 2, { silent: false })).toBe(true);
  });

  it("compares roof_type, category, and type in portfolio list equality", () => {
    const base: PortfolioProject = {
      id: "a",
      name: "Roofing, Oakland",
      address: null,
      description: null,
      project_type: "residential",
      project_category: "Residential",
      roof_type: "Shingles",
      is_public: true,
      is_featured: false,
      created_at: "2026-01-01T00:00:00Z",
    };
    expect(portfolioProjectRowEqual(base, { ...base })).toBe(true);
    expect(portfolioProjectRowEqual(base, { ...base, roof_type: "TPO" })).toBe(false);
    expect(
      portfolioListsEqual([base], [{ ...base, project_category: "Commercial" }])
    ).toBe(false);
  });

  it("only applies portfolio success when generation is newest successful", () => {
    let lastApplied = 0;
    expect(shouldApplyPortfolioSuccess(1, lastApplied)).toBe(true);
    lastApplied = nextAppliedSuccessGeneration(1, lastApplied);
    expect(lastApplied).toBe(1);
    // silent gen 2 failed — lastApplied stays 1; in-flight gen 1 success still applies
    expect(shouldApplyPortfolioSuccess(1, lastApplied)).toBe(true);
    expect(shouldApplyPortfolioSuccess(2, lastApplied)).toBe(true);
    lastApplied = nextAppliedSuccessGeneration(2, lastApplied);
    expect(lastApplied).toBe(2);
    expect(shouldApplyPortfolioSuccess(1, lastApplied)).toBe(false);
  });

  it("surfaces first-load failure after a silent fetch failed without applying", () => {
    const firstGen = 1;
    const silentGen = 2;
    const lastApplied = 0;
    expect(shouldSurfacePortfolioLoadFailure(silentGen, silentGen, lastApplied)).toBe(true);
    expect(shouldSurfacePortfolioLoadFailure(firstGen, silentGen, lastApplied)).toBe(true);
    expect(shouldSurfacePortfolioLoadFailure(firstGen, silentGen, silentGen)).toBe(false);
  });
});