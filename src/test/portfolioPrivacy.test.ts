import { describe, it, expect } from "vitest";
import {
  parseCityFromAddressString,
  inferCity,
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
  sanitizePublicRoofType,
  looksLikeInitialsPersonName,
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
  it("title-cases allowlisted cities only", () => {
    expect(titleCaseCity("pleasanton")).toBe("Pleasanton");
    expect(titleCaseCity("not a real place")).toBeNull();
  });

  it("keeps allowlisted API titles when notes exist but address has no city", () => {
    const base = {
      roof_type: "Shingles",
      project_type: "residential",
      project_category: "Residential",
      is_public: true,
      is_featured: false,
      created_at: "2026-01-01T00:00:00Z",
    };
    expect(
      resolvePublicProjectNameFromProject({
        id: "a",
        name: "Shingles, San Jose",
        address: null,
        description: "Spartan Prayer Room project",
        ...base,
      })
    ).toBe("Shingles, San Jose");
    expect(
      resolvePublicProjectNameFromProject({
        id: "b",
        name: "Shingles, San Jose",
        address: "299 Paseo de San Carlos • San Jose, CA 95112",
        description: "Spartan Prayer Room project",
        ...base,
      })
    ).toBe("Shingles, San Jose");
    expect(
      resolvePublicProjectNameFromProject({
        id: "c",
        name: "Brian Dougherty - Berkeley",
        address: null,
        description: "Spartan Prayer Room project",
        ...base,
      })
    ).toBe("Shingles, Bay Area");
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
          name: "VA Seattle Spinal – Roof Replacement & Plaza TPO Waterproofing",
          roof_type: "TPO",
        }),
      })
    ).toBe("VA Seattle Spinal – Roof Replacement & Plaza TPO Waterproofing");
    expect(
      resolvePublicProjectNameFromProject({
        ...baseProject({
          name: "VA Seattle Spinal – Roof Replacement",
          roof_type: "TPO",
          address: "Seattle, WA",
        }),
      })
    ).toBe("TPO, Seattle");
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

  it("strips USA suffix and never uses US/USA or state codes as the city", () => {
    expect(parseCityFromAddressString("3283 Burdeck Dr, Oakland, CA 94602, USA")).toBe("Oakland");
    expect(parseCityFromAddressString("1630 172nd Ave, Hayward, CA 94541, USA")).toBe("Hayward");
    expect(
      parseCityFromAddressString("249 Santa Rosa Ave, San Francisco, CA 94112, USA")
    ).toBe("San Francisco");
    expect(parseCityFromAddressString("155 De Haro St, San Francisco, CA 94103, USA")).toBe(
      "San Francisco"
    );
    expect(parseCityFromAddressString("524 Central Ave, San Francisco, CA 94117, USA")).toBe(
      "San Francisco"
    );
    expect(parseCityFromAddressString("53 Linaria Way, Portola Valley, CA 94028, USA")).toBe(
      "Portola Valley"
    );
    expect(parseCityFromAddressString("500 Main St, Seattle, WA 98101, USA")).toBe("Seattle");
    expect(parseCityFromAddressString("Seattle, WA")).toBe("Seattle");
  });

  it("keeps St Helena as a city after Avenue/St street tokens", () => {
    expect(parseCityFromAddressString("300 Oak Avenue St Helena, CA 94574")).toBe("St Helena");
    expect(parseCityFromAddressString("123 Main Street, St Helena, CA 94574")).toBe("St Helena");
    expect(parseCityFromAddressString("St Helena, CA 94574")).toBe("St Helena");
    expect(parseCityFromAddressString("300 Oak Avenue St. Helena, CA 94574")).toMatch(/^St\.? Helena$/);
    expect(parseCityFromAddressString("123 Main St Belmont")).toBe("Belmont");
    expect(parseCityFromAddressString("123 Main St St Helena")).toBe("St Helena");
  });

  it("parses bare cities and city/state/zip without a trailing street suffix", () => {
    expect(parseCityFromAddressString("Castro Valley, CA 94546")).toBe("Castro Valley");
    expect(parseCityFromAddressString("San Carlos, CA 94070")).toBe("San Carlos");
    expect(parseCityFromAddressString("American Canyon, CA 94503")).toBe("American Canyon");
    expect(parseCityFromAddressString("500 Broadway San Carlos, CA 94070")).toBe("San Carlos");
    expect(parseCityFromAddressString("Pleasanton, CA 94002-1234")).toBe("Pleasanton");
    expect(
      inferCity(
        baseProject({
          name: "Brian Dougherty - Berkeley",
          address: "Berkeley, CA 94710",
        })
      )
    ).toBe("Berkeley");
  });

  it("allowlists roof_type for marketing titles, badges, and alt text", () => {
    expect(sanitizePublicRoofType("Fernanda Garcia")).toBe("Roofing Project");
    const proj = baseProject({
      name: "Fernanda Garcia, Oakland",
      roof_type: "Fernanda Garcia",
      address: "3283 Burdeck Dr, Oakland, CA 94602, USA",
    });
    expect(resolvePublicProjectName(proj)).toBe("Roofing Project, Oakland");
    const photo: PortfolioPhoto = {
      id: "ph",
      project_id: "p1",
      photo_url: "https://x.test/sign/a",
      thumbnail_url: null,
      caption: null,
      photo_tag: "after",
      is_highlighted_after: true,
      is_highlighted_before: false,
      uploaded_at: "2026-01-01T00:00:00Z",
    };
    const alt = portfolioPhotoAltText(proj, photo);
    expect(alt).not.toMatch(/Fernanda|Garcia/i);
    expect(alt).toMatch(/Roofing project/i);
  });

  it("picks bullet-segment and rightmost city over street false positives", () => {
    expect(
      parseCityFromAddressString("299 Paseo de San Carlos • San Jose, CA 95112")
    ).toBe("San Jose");
    expect(parseCityFromAddressString("299 Paseo de San Carlos • Oakland, CA")).toBe(
      "Oakland"
    );
    expect(
      parseCityFromAddressString("500 Paseo de San Carlos, CA 94070 • Redwood City, CA")
    ).toBe("Redwood City");
    expect(parseCityFromAddressString("123 Corte Madera Ave • Corte Madera, CA")).toBe(
      "Corte Madera"
    );
    expect(
      parseCityFromAddressString("500 Grand Ave, South San Francisco, CA 94080")
    ).toBe("South San Francisco");
    expect(parseCityFromAddressString("1 Main St, East Palo Alto, CA 94303")).toBe("East Palo Alto");
    expect(parseCityFromAddressString("2 Oak Rd, Los Altos Hills, CA 94022")).toBe(
      "Los Altos Hills"
    );
    expect(parseCityFromAddressString("300 Oak Avenue, Saint Helena, CA 94574")).toBe("St Helena");
  });

  it("matches allowlisted cities in bullet addresses (round 5)", () => {
    expect(parseCityFromAddressString("1654 Clay Dr • Los Altos, CA 94024")).toBe("Los Altos");
    expect(parseCityFromAddressString("786 Malarin Ave • Santa Clara, California 95050")).toBe(
      "Santa Clara"
    );
    expect(parseCityFromAddressString("2320 Tasso Street • Palo Alto, CA 94301")).toBe("Palo Alto");
    expect(parseCityFromAddressString("340 Corte Madera Ave • Corte Madera, California 94925")).toBe(
      "Corte Madera"
    );
    const stable = baseProject({
      name: "Shingles, Oakland",
      roof_type: "Shingles",
      address: "3283 Burdeck Dr, Oakland, CA 94602, USA",
    });
    expect(resolvePublicProjectName(stable)).toBe("Shingles, Oakland");
    expect(resolvePublicProjectName({ ...stable, name: "IGNORED", address: "Hayward, CA" })).toBe(
      "Shingles, Hayward"
    );
  });

  it("never publishes emails, dash person tails, or money in titles", () => {
    const emailCases = [
      baseProject({
        name: "Brian Dougherty - jane.doe@gmail.com",
        roof_type: "Shingles",
        address: "Berkeley, CA",
      }),
      baseProject({
        name: "Contact jane.doe@example.com",
        roof_type: "Flat Roof",
        address: "Oakland, CA",
      }),
      baseProject({
        name: "Shingles, Oakland jane@example.com",
        roof_type: "Shingles",
        address: "Oakland, CA",
      }),
    ];
    for (const p of emailCases) {
      const title = resolvePublicProjectName(p);
      expect(title).not.toMatch(/@/);
      expect(title).not.toMatch(/jane|doe|Brian/i);
    }
    expect(
      resolvePublicProjectName(
        baseProject({
          name: "Jane Doe – Berkeley",
          roof_type: "Shingles",
          address: "Berkeley, CA",
        })
      )
    ).toBe("Shingles, Berkeley");
    expect(
      resolvePublicProjectName(
        baseProject({
          name: "Jane Doe — Oakland",
          roof_type: "Flat Roof",
          address: "Oakland, CA",
        })
      )
    ).toBe("Flat Roof, Oakland");
    expect(
      resolvePublicProjectName(
        baseProject({
          name: "Shingles, Oakland $4,200",
          roof_type: "Shingles",
          address: "Oakland, CA",
        })
      )
    ).toBe("Shingles, Oakland");
    expect(
      resolvePublicProjectName(
        baseProject({
          name: "VA Medical - Maria Lopez",
          roof_type: "TPO",
          address: "Seattle, WA",
        })
      )
    ).toBe("TPO, Seattle");
  });

  it("rejects VA person probes but keeps institutional VA titles", () => {
    expect(looksLikeInitialsPersonName("VA Garcia")).toBe(true);
    expect(
      resolvePublicProjectNameFromProject(
        baseProject({ name: "VA Garcia", roof_type: "Shingles", address: "San Jose, CA" })
      )
    ).toBe("Shingles, San Jose");
    expect(
      resolvePublicProjectNameFromProject(
        baseProject({ name: "VA Garcia, San Jose", roof_type: "Flat Roof", address: null })
      )
    ).toBe("Flat Roof, Bay Area");
    expect(
      resolvePublicProjectNameFromProject(
        baseProject({
          name: "VA Smith 123 Oak Street San Jose",
          roof_type: "TPO",
          address: "123 Oak Street, San Jose, CA",
        })
      )
    ).toBe("TPO, San Jose");
    expect(
      resolvePublicProjectNameFromProject(
        baseProject({
          name: "VA Seattle Spinal – Roof Replacement & Plaza TPO Waterproofing",
          roof_type: "TPO",
        })
      )
    ).toBe("VA Seattle Spinal – Roof Replacement & Plaza TPO Waterproofing");
    expect(
      resolvePublicProjectNameFromProject(
        baseProject({
          name: "VA Medical - Maria Lopez",
          roof_type: "TPO",
          address: "VA Hospital, Seattle, WA",
        })
      )
    ).not.toBe("VA Medical - Maria Lopez");
  });
});