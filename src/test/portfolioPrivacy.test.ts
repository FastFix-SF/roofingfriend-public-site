import { describe, it, expect } from "vitest";
import {
  containsSensitiveMarketingText,
  parseCityFromAddressString,
  resolvePublicProjectName,
  looksLikePersonDashAddress,
  sanitizeProjectDescription,
  portfolioPhotoAltText,
} from "@/lib/portfolioPrivacy";
import {
  formatMarketingNameFromProject,
  inferCityFromProject,
  resolvePublicProjectNameFromProject,
} from "@/lib/portfolioPrivacyCore.mjs";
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
    expect(looksLikePersonDashAddress("Jane Doe - Berkeley")).toBe(true);
    expect(
      looksLikePersonDashAddress("Valley View Elementary - Transitional Kindergarten Bldg 2")
    ).toBe(false);
  });

  it("replaces live API name shape with roof type and city", () => {
    const project = baseProject();
    expect(resolvePublicProjectName(project)).toBe("Flat Roof, Berkeley");
    expect(sanitizeProjectDescription(project.description)).toBeNull();
  });

  it("scrubs phone, email, budget, and NAME - phone shapes", () => {
    expect(containsSensitiveMarketingText("Chris - 415-555-1234 Ext.7")).toBe(true);
    expect(containsSensitiveMarketingText("crew@roofingfriend.com")).toBe(true);
    expect(containsSensitiveMarketingText("Budget: $48,720.91")).toBe(true);
    expect(containsSensitiveMarketingText("Fernanda Garcia signed the contract")).toBe(true);
    expect(containsSensitiveMarketingText("1711 Tenth St cleanup")).toBe(true);
    expect(containsSensitiveMarketingText("Unit #4B")).toBe(true);
    expect(containsSensitiveMarketingText("138 Main work")).toBe(true);
  });

  it("parses Union City from bullet address without hyphenated street false positive", () => {
    expect(
      parseCityFromAddressString("33300 Alvarado-Niles Rd • Union City, California 94587")
    ).toBe("Union City");
    const alvarado: PortfolioProject = {
      ...baseProject({
        id: "alvarado",
        name: "33300 Alvarado-Niles Rd",
        address: "33300 Alvarado-Niles Rd • Union City, California 94587",
        roof_type: "Standing Seam",
        description: null,
      }),
    };
    expect(resolvePublicProjectNameFromProject(alvarado)).toBe("Standing Seam, Union City");
  });

  it("parses Tiburon from Gilmartin snapshot row", () => {
    const gilmartin: PortfolioProject = {
      id: "918d8fb4-b392-45c5-af40-132c43e0f1c9",
      name: "138 Gilmartin Dr",
      address: "138 Gilmartin Drive, Tiburon",
      description: null,
      project_type: null,
      project_category: "Residential",
      roof_type: "Metal Panels",
      is_public: true,
      is_featured: true,
      created_at: "2025-08-13T21:35:31Z",
    };
    expect(inferCityFromProject(gilmartin)).toBe("Tiburon");
    expect(formatMarketingNameFromProject(gilmartin)).toBe("Metal Panels, Tiburon");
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