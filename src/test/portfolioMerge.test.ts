import { describe, it, expect } from "vitest";
import {
  mergePhotoMaps,
  mergePortfolioProjects,
  sanitizePhotoMapForDisplay,
  photoThumbnailSrc,
  photoFullSizeSrc,
  collectDisplayUrls,
  isUnsafePublicStorageUrl,
  type PortfolioPhoto,
  type PortfolioProject,
} from "@/lib/portfolioMerge";
import { resolvePublicProjectName } from "@/lib/portfolioPrivacy";

const PROJECT_ID = "918d8fb4-b392-45c5-af40-132c43e0f1c9";

const publicUrl =
  "https://example.supabase.co/storage/v1/object/public/project-photos/projects/x/photo.jpeg";
const renderPublic =
  "https://example.supabase.co/render/image/public/project-photos/thumb.jpeg";
const signedUrl =
  "https://example.supabase.co/storage/v1/object/sign/project-photos/projects/x/photo.jpeg?token=abc";
const signedThumb =
  "https://example.supabase.co/storage/v1/object/sign/project-photos/projects/x/thumbs/photo.jpeg?token=abc";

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
  it("rejects any /object/public/ bucket and /render/image/public/", () => {
    expect(isUnsafePublicStorageUrl(publicUrl)).toBe(true);
    expect(isUnsafePublicStorageUrl("https://x/object/public/other-bucket/z")).toBe(true);
    expect(isUnsafePublicStorageUrl(renderPublic)).toBe(true);
    expect(isUnsafePublicStorageUrl(signedUrl)).toBe(false);
  });

  it("replaces snapshot public URLs with API signed URLs for the same project", () => {
    const merged = mergePhotoMaps(
      { [PROJECT_ID]: [makePhoto()] },
      {
        [PROJECT_ID]: [
          makePhoto({ photo_url: signedUrl, thumbnail_url: signedThumb }),
        ],
      }
    );
    expect(merged[PROJECT_ID][0].photo_url).toContain("/object/sign/");
    expect(collectDisplayUrls(merged).every((u) => !isUnsafePublicStorageUrl(u))).toBe(true);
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
      { ...snapshot[0], name: "Metal Panels, Tiburon", address: null },
    ];
    const merged = mergePortfolioProjects(snapshot, api);
    expect(merged[0].name).toBe("Metal Panels, Tiburon");
    expect(merged[0].address).toBeNull();
  });

  it("keeps allowlisted API title when description is present and strips CRM fields", () => {
    const merged = mergePortfolioProjects(
      [],
      [
        {
          id: "api-1",
          name: "Shingles, San Jose",
          address: null,
          description: "Spartan Prayer Room project",
          project_type: null,
          project_category: null,
          roof_type: "Shingles",
          is_public: true,
          is_featured: false,
          created_at: "2026-01-01T00:00:00Z",
          full_story: "secret",
          work_summary: "secret",
          seo_alt_text: "secret",
          story_caption: "secret",
        } as PortfolioProject & Record<string, unknown>,
      ]
    );
    expect(merged[0].name).toBe("Shingles, San Jose");
    expect(merged[0].description).toBeNull();
    expect((merged[0] as Record<string, unknown>).full_story).toBeUndefined();
  });

  it("sanitizes snapshot street titles at merge time", () => {
    const merged = mergePortfolioProjects(
      [
        {
          id: "snap",
          name: "Brian Dougherty - 1711 Tenth St, Berkeley, CA 94710",
          address: "Berkeley, CA 94710",
          description: "1711 Tenth St",
          project_type: null,
          project_category: "Residential",
          roof_type: "Flat Roof",
          is_public: true,
          is_featured: false,
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
      []
    );
    expect(merged[0].name).toBe("Flat Roof, Berkeley");
    expect(merged[0].description).toBeNull();
    expect(resolvePublicProjectName(merged[0])).toBe("Flat Roof, Berkeley");
  });

  it("sanitizes snapshot-only photos so no public URL is displayable", () => {
    const sanitized = sanitizePhotoMapForDisplay({ [PROJECT_ID]: [makePhoto()] });
    expect(Object.keys(sanitized)).toHaveLength(0);
    expect(photoThumbnailSrc(makePhoto())).toBeNull();
  });

  it("photoFullSizeSrc prefers full photo_url over thumbnail", () => {
    const photo = makePhoto({ photo_url: signedUrl, thumbnail_url: signedThumb });
    expect(photoThumbnailSrc(photo)).toContain("/thumbs/");
    expect(photoFullSizeSrc(photo)).not.toContain("/thumbs/");
    expect(photoFullSizeSrc(photo)).toContain("/projects/x/photo.jpeg");
  });
});