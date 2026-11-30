import { describe, it, expect } from "vitest";
import {
  containsStreetAddress,
  formatMarketingName,
  looksLikePersonDashAddress,
  looksLikeStreetAddressTitle,
  resolvePublicProjectName,
  sanitizeProjectDescription,
  portfolioPhotoAltText,
} from "@/lib/portfolioPrivacy";
import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";

const LIVE_NAME = "Brian Dougherty - 1711 Tenth St, Berkeley, CA 94710";

function baseProject(overrides: Partial<PortfolioProject> = {}): PortfolioProject {
  return {
    id: "p1",
    name: LIVE_NAME,
    address: null,
    description: "Re-roof at 1711 Tenth St",
    project_type: "residential",
    project_category: "Residential",
    roof_type: "Flat Roof",
    is_public: true,
    is_featured: false,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("portfolioPrivacy", () => {
  it("detects person-dash-address and ordinal street patterns", () => {
    expect(looksLikePersonDashAddress(LIVE_NAME)).toBe(true);
    expect(looksLikeStreetAddressTitle("138 Gilmartin Dr")).toBe(true);
    expect(containsStreetAddress("Work at 1711 Tenth St")).toBe(true);
  });

  it("replaces live API name shape with roof type and city", () => {
    const project = baseProject();
    expect(resolvePublicProjectName(project)).toBe("Flat Roof, Berkeley");
    expect(sanitizeProjectDescription(project.description)).toBeNull();
  });

  it("keeps already-safe marketing titles", () => {
    expect(resolvePublicProjectName(baseProject({ name: "Metal Panels, Tiburon" }))).toBe(
      "Metal Panels, Tiburon"
    );
  });

  it("formats fallback when city unknown", () => {
    expect(
      formatMarketingName(
        baseProject({
          name: "999 Nowhere",
          roof_type: null,
          address: null,
        })
      )
    ).toBe("Roofing, Bay Area");
  });

  it("alt text omits street tokens", () => {
    const photo: PortfolioPhoto = {
      id: "ph",
      project_id: "p1",
      photo_url: "https://x.test/sign/a",
      thumbnail_url: null,
      caption: "1711 Tenth St cleanup",
      photo_tag: "after",
      is_highlighted_after: true,
      is_highlighted_before: false,
      uploaded_at: "2026-01-01T00:00:00Z",
    };
    const alt = portfolioPhotoAltText(baseProject(), photo);
    expect(alt).not.toMatch(/1711|Tenth|St\b/i);
    expect(alt).toContain("Flat Roof, Berkeley");
  });
});