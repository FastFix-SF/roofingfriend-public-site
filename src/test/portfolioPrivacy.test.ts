import { describe, it, expect } from "vitest";
import {
  parseCityFromAddressString,
  resolvePublicProjectName,
  looksLikePersonDashAddress,
  looksLikePersonCommaCity,
  sanitizeProjectDescription,
  sanitizePhotoCaption,
  portfolioPhotoAltText,
} from "@/lib/portfolioPrivacy";
import {
  resolvePublicProjectNameFromProject,
  titleCaseCity,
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
  it("title-cases parsed cities", () => {
    expect(titleCaseCity("pleasanton")).toBe("Pleasanton");
  });

  it("parses city after the last street suffix before CA ZIP variants", () => {
    expect(parseCityFromAddressString("4109 Skymont Drive Belmont, CA, 94002, US")).toBe(
      "Belmont"
    );
    expect(parseCityFromAddressString("1464 Sierra Avenue San Jose, CA, 95126, US")).toBe(
      "San Jose"
    );
    expect(parseCityFromAddressString("480 Adams Way Pleasanton, CA 94566")).toBe("Pleasanton");
    expect(parseCityFromAddressString("480 Adams Way Pleasanton, CA, 94566, US")).toBe(
      "Pleasanton"
    );
  });

  it("does not treat street tokens as the city", () => {
    expect(parseCityFromAddressString("480 Adams Way Pleasanton, CA 94566")).not.toBe(
      "Adams Way Pleasanton"
    );
  });

  it("replaces person-comma-city names and drops all public descriptions/captions", () => {
    expect(looksLikePersonCommaCity("Fernanda Garcia, Oakland")).toBe(true);
    expect(
      resolvePublicProjectName(
        baseProject({
          name: "Fernanda Garcia, Oakland",
          roof_type: "Shingles",
          address: "Fernanda Garcia, Oakland, CA",
        })
      )
    ).toBe("Shingles, Oakland");
    expect(sanitizeProjectDescription("Spanish crew notes")).toBeNull();
    expect(sanitizePhotoCaption("Work order #123")).toBeNull();

    const photo: PortfolioPhoto = {
      id: "ph",
      project_id: "p1",
      photo_url: "https://x.test/sign/a",
      thumbnail_url: null,
      caption: "Agustin Guerrero saca las laminas",
      photo_tag: "after",
      is_highlighted_after: true,
      is_highlighted_before: false,
      uploaded_at: "2026-01-01T00:00:00Z",
    };
    const alt = portfolioPhotoAltText(
      baseProject({ name: "Shingles, Oakland", roof_type: "Shingles" }),
      photo
    );
    expect(alt).not.toMatch(/Agustin|Guerrero|laminas/i);
  });

  it("detects person-dash-address and keeps institutional titles", () => {
    expect(looksLikePersonDashAddress(LIVE_NAME)).toBe(true);
    expect(looksLikePersonDashAddress("Jane Doe - Berkeley")).toBe(true);
    expect(
      looksLikePersonDashAddress("Valley View Elementary - Transitional Kindergarten Bldg 2")
    ).toBe(false);
    expect(
      resolvePublicProjectNameFromProject({
        ...baseProject({
          name: "VA Seattle Spinal – Roof Replacement",
          roof_type: "TPO",
        }),
      })
    ).toContain("VA Seattle");
  });

  it("parses Union City and Tiburon from snapshot-style addresses", () => {
    expect(
      parseCityFromAddressString("33300 Alvarado-Niles Rd • Union City, California 94587")
    ).toBe("Union City");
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
    expect(resolvePublicProjectNameFromProject(gilmartin)).toBe("Metal Panels, Tiburon");
  });
});