import { describe, it, expect } from "vitest";
import {
  mergePhotoMaps,
  mergePortfolioProjects,
  sanitizePhotoMapForDisplay,
  photoDisplaySrc,
  collectDisplayUrls,
  looksLikeStreetAddressTitle,
  type PortfolioPhoto,
  type PortfolioProject,
} from "@/lib/portfolioMerge";

const PROJECT_ID = "918d8fb4-b392-45c5-af40-132c43e0f1c9";

const publicUrl =
  "https://example.supabase.co/storage/v1/object/public/project-photos/projects/x/photo.jpeg";
const signedUrl =
  "https://example.supabase.co/storage/v1/object/sign/project-photos/projects/x/photo.jpeg?token=abc";

function makePhoto(overrides: Partial<PortfolioPhoto> = {}): PortfolioPhoto {
  return {
    id: "photo-1",
    project_id: PROJECT_ID,
    photo_url: publicUrl,
    thumbnail_url: null,
    caption: null,
    photo_tag: "after",
    is_highlighted_after: true,
    is_highlighted_before: false,
    uploaded_at: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("portfolioMerge", () => {
  it("replaces snapshot public URLs with API signed URLs for the same project", () => {
    const snapshot = {
      [PROJECT_ID]: [makePhoto()],
    };
    const api = {
      [PROJECT_ID]: [
        makePhoto({
          photo_url: signedUrl,
          thumbnail_url: signedUrl.replace("photo", "thumb"),
        }),
      ],
    };

    const merged = mergePhotoMaps(snapshot, api);
    expect(merged[PROJECT_ID][0].photo_url).toContain("/object/sign/");
    expect(collectDisplayUrls(merged).every((u) => !u.includes("/object/public/"))).toBe(
      true
    );
  });

  it("overlays API project names and clears address", () => {
    const snapshot: PortfolioProject[] = [
      {
        id: PROJECT_ID,
        name: "138 Gilmartin Dr",
        address: "138 Gilmartin Drive, Tiburon",
        description: null,
        project_type: null,
        project_category: "Residential",
        roof_type: "Metal Panels",
        is_public: true,
        is_featured: true,
        created_at: "2025-08-13T21:35:31Z",
      },
    ];
    const api: PortfolioProject[] = [
      {
        ...snapshot[0],
        name: "Metal Panels, Tiburon",
        address: null,
      },
    ];

    const merged = mergePortfolioProjects(snapshot, api);
    expect(merged[0].name).toBe("Metal Panels, Tiburon");
    expect(merged[0].address).toBeNull();
  });

  it("appends API-only project ids", () => {
    const snapshot: PortfolioProject[] = [];
    const api: PortfolioProject[] = [
      {
        id: "new-project",
        name: "Flat Roof, San Francisco",
        address: null,
        description: null,
        project_type: null,
        project_category: "Commercial",
        roof_type: "Flat Roof",
        is_public: true,
        is_featured: false,
        created_at: "2026-01-01T00:00:00Z",
      },
    ];
    const merged = mergePortfolioProjects(snapshot, api);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe("new-project");
  });

  it("sanitizes snapshot-only photos so no public URL is displayable", () => {
    const map = { [PROJECT_ID]: [makePhoto()] };
    const sanitized = sanitizePhotoMapForDisplay(map);
    expect(Object.keys(sanitized)).toHaveLength(0);
    expect(photoDisplaySrc(makePhoto())).toBeNull();
  });

  it("detects street-address-style snapshot titles", () => {
    expect(looksLikeStreetAddressTitle("138 Gilmartin Dr")).toBe(true);
    expect(looksLikeStreetAddressTitle("Flat Roof, San Francisco")).toBe(false);
  });

  it("never exposes /object/public/ through collectDisplayUrls after merge", () => {
    const merged = mergePhotoMaps(
      { [PROJECT_ID]: [makePhoto()] },
      { [PROJECT_ID]: [makePhoto({ photo_url: signedUrl })] }
    );
    const urls = collectDisplayUrls(merged);
    expect(urls.some((u) => u.includes("/object/public/project-photos/"))).toBe(false);
    expect(urls[0]).toContain("/object/sign/");
  });
});