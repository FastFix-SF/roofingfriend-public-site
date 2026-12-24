import { describe, it, expect } from "vitest";
import {
  buildPortfolioViewFromApi,
  buildPortfolioViewOnApiFailure,
} from "@/lib/portfolioData";
import {
  collectDisplayUrls,
  isUnsafePublicStorageUrl,
  photoThumbnailSrc,
  type PortfolioPhoto,
  type PortfolioProject,
} from "@/lib/portfolioMerge";
import { resolvePublicProjectName } from "@/lib/portfolioPrivacy";

const signedFull =
  "https://example.supabase.co/storage/v1/object/sign/project-photos/projects/x/full.jpeg?token=a";
const signedThumb =
  "https://example.supabase.co/storage/v1/object/sign/project-photos/projects/x/thumbs/full.jpeg?token=a";
const publicFull =
  "https://example.supabase.co/storage/v1/object/public/other-bucket/x.jpeg";

describe("portfolioData", () => {
  it("on invoke failure uses snapshot without public image urls", () => {
    const view = buildPortfolioViewOnApiFailure();
    const urls = collectDisplayUrls(view.photoMap);
    expect(urls.every((u) => !isUnsafePublicStorageUrl(u))).toBe(true);
  });

  it("prefers signed photos when API returns mixed public+signed list", () => {
    const project: PortfolioProject = {
      id: "mix-1",
      name: "Brian Dougherty - 1711 Tenth St, Berkeley, CA",
      address: "Berkeley, CA 94710",
      description: null,
      project_type: null,
      project_category: "Residential",
      roof_type: "Shingles",
      is_public: true,
      is_featured: false,
      created_at: "2026-01-01T00:00:00Z",
    };
    const photos: PortfolioPhoto[] = [
      {
        id: "bad",
        project_id: "mix-1",
        photo_url: publicFull,
        thumbnail_url: null,
        caption: null,
        photo_tag: "after",
        is_highlighted_after: false,
        is_highlighted_before: false,
        uploaded_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "good",
        project_id: "mix-1",
        photo_url: signedFull,
        thumbnail_url: signedThumb,
        caption: null,
        photo_tag: "after",
        is_highlighted_after: true,
        is_highlighted_before: false,
        uploaded_at: "2026-01-01T00:00:00Z",
      },
    ];

    const view = buildPortfolioViewFromApi([project], { "mix-1": photos });
    expect(view.photoMap["mix-1"]).toHaveLength(1);
    expect(photoThumbnailSrc(view.photoMap["mix-1"][0])).toContain("/thumbs/");
    expect(resolvePublicProjectName(view.projects.find((p) => p.id === "mix-1")!)).toBe(
      "Shingles, Berkeley"
    );
  });

  it("drops projects when API returns an empty photo array", () => {
    const project: PortfolioProject = {
      id: "empty-photos",
      name: "Standing Seam, Oakland",
      address: null,
      description: null,
      project_type: null,
      project_category: "Residential",
      roof_type: "Standing Seam",
      is_public: true,
      is_featured: false,
      created_at: "2026-01-01T00:00:00Z",
    };
    const view = buildPortfolioViewFromApi([project], { "empty-photos": [] });
    expect(view.photoMap["empty-photos"]).toBeUndefined();
  });
});