import { test, expect } from "@playwright/test";

const SIGNED =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/photo.jpeg?token=test";
const SIGNED_THUMB =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/thumb.jpeg?token=test";

const MOCK_BODY = {
  projects: [
    {
      id: "mock-project-1",
      name: "Flat Roof, San Francisco",
      address: null,
      description: null,
      project_type: "commercial",
      project_category: "Commercial",
      roof_type: "Flat Roof",
      is_public: true,
      is_featured: true,
      created_at: "2026-01-15T12:00:00Z",
    },
  ],
  photos: {
    "mock-project-1": [
      {
        id: "mock-photo-1",
        project_id: "mock-project-1",
        photo_url: SIGNED,
        thumbnail_url: SIGNED_THUMB,
        caption: null,
        photo_tag: "after",
        is_highlighted_before: false,
        is_highlighted_after: true,
        uploaded_at: "2026-01-15T12:00:00Z",
      },
    ],
  },
};

test.describe("Portfolio page", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/functions/v1/get-portfolio", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_BODY),
      });
    });
  });

  test("renders signed portfolio images and no public bucket URLs", async ({ page }) => {
    await page.goto("/portfolio");

    await expect(page.getByRole("heading", { name: "Flat Roof, San Francisco" })).toBeVisible({
      timeout: 15_000,
    });

    const imgs = page.locator("img[src]");
    const count = await imgs.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const src = await imgs.nth(i).getAttribute("src");
      if (!src) continue;
      if (src.includes("project-photos")) {
        expect(src).not.toContain("/object/public/project-photos/");
      }
    }

    await expect(page.locator(`img[src*="object/sign/project-photos"]`).first()).toBeVisible();

    await page.getByRole("button", { name: /View project details: Flat Roof, San Francisco/i }).click();
    await expect(
      page.locator('[class*="z-50"] h3', { hasText: "Flat Roof, San Francisco" })
    ).toBeVisible();

    const detailImgs = page.locator('[class*="z-50"] img[src*="object/sign"]');
    await expect(detailImgs.first()).toBeVisible();

    await expect(page.getByText(/138 Gilmartin/i)).toHaveCount(0);
  });
});