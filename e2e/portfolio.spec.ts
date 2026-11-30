import { test, expect } from "@playwright/test";

const SIGNED =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/full.jpeg?token=test";
const SIGNED_THUMB =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/thumbs/full.jpeg?token=test";
const SIGNED_BEFORE =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/before-full.jpeg?token=test";
const SIGNED_BEFORE_THUMB =
  "https://fedlvxiqevyuzeprsknu.supabase.co/storage/v1/object/sign/project-photos/projects/mock/thumbs/before-full.jpeg?token=test";

const MINI_JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAGn/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQL/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AX//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AX//2Q==",
  "base64"
);

const MOCK_BODY = {
  projects: [
    {
      id: "mock-project-1",
      name: "Brian Dougherty - 1711 Tenth St, Berkeley, CA 94710",
      address: "Berkeley, CA 94710",
      description: "Cleanup at 1711 Tenth St",
      project_type: "commercial",
      project_category: "Commercial",
      roof_type: "Flat Roof",
      is_public: true,
      is_featured: true,
      created_at: "2026-01-15T12:00:00Z",
    },
    {
      id: "mock-project-2",
      name: "Shingles, San Jose",
      address: null,
      description: "Spartan Prayer Room project",
      project_type: "residential",
      project_category: null,
      roof_type: "Shingles",
      is_public: true,
      is_featured: false,
      created_at: "2026-01-10T12:00:00Z",
    },
  ],
  photos: {
    "mock-project-2": [
      {
        id: "mock-photo-2",
        project_id: "mock-project-2",
        photo_url: SIGNED,
        thumbnail_url: SIGNED_THUMB,
        caption: null,
        photo_tag: "after",
        is_highlighted_before: false,
        is_highlighted_after: true,
        uploaded_at: "2026-01-10T12:00:00Z",
      },
    ],
    "mock-project-1": [
      {
        id: "mock-photo-before",
        project_id: "mock-project-1",
        photo_url: SIGNED_BEFORE,
        thumbnail_url: SIGNED_BEFORE_THUMB,
        caption: null,
        photo_tag: "before",
        is_highlighted_before: true,
        is_highlighted_after: false,
        uploaded_at: "2026-01-14T12:00:00Z",
      },
      {
        id: "mock-photo-1",
        project_id: "mock-project-1",
        photo_url: SIGNED,
        thumbnail_url: SIGNED_THUMB,
        caption: "1711 Tenth St — after",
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

    await page.route("**/object/sign/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "image/jpeg",
        body: MINI_JPEG,
      });
    });
  });

  test("renders signed portfolio images, marketing titles, and full-size lightbox", async ({
    page,
  }) => {
    await page.goto("/portfolio");

    await expect(page.getByRole("heading", { name: "Flat Roof, Berkeley" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { name: "Shingles, San Jose" })).toBeVisible();
    await expect(page.getByText(/Spartan Prayer Room/i)).toHaveCount(0);
    await expect(page.getByText(/1711 Tenth/i)).toHaveCount(0);
    await expect(page.getByText(/Brian Dougherty/i)).toHaveCount(0);
    await expect(page.getByText(/Gilmartin/i)).toHaveCount(0);

    const imgs = page.locator("img[src]");
    const count = await imgs.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const src = await imgs.nth(i).getAttribute("src");
      if (!src) continue;
      if (src.includes("/object/public/") || src.includes("/render/image/public/")) {
        throw new Error(`public storage url in img: ${src}`);
      }
    }

    const cardThumb = page.locator(`img[src*="thumbs/full.jpeg"]`).first();
    await expect(cardThumb).toBeVisible();

    const naturalWidth = await cardThumb.evaluate((img: HTMLImageElement) => {
      return img.naturalWidth;
    });
    expect(naturalWidth).toBeGreaterThan(0);

    await page
      .getByRole("button", { name: /View project details: Flat Roof, Berkeley/i })
      .click();

    const compareAfter = page.locator('[class*="z-50"] img[src*="projects/mock/full.jpeg"]');
    const compareBefore = page.locator('[class*="z-50"] img[src*="projects/mock/before-full.jpeg"]');
    await expect(compareAfter).toBeVisible();
    await expect(compareBefore).toBeVisible();
    await expect(compareAfter).not.toHaveAttribute("src", /thumbs/);
    await expect(compareBefore).not.toHaveAttribute("src", /thumbs/);

    await page
      .locator('[class*="z-50"] button')
      .filter({ has: page.locator('img[src*="thumbs/full.jpeg"]') })
      .click();

    const lightboxImg = page.locator('[class*="z-\\[60\\]"] img[src*="object/sign"]');
    await expect(lightboxImg).toBeVisible();
    const lbSrc = await lightboxImg.getAttribute("src");
    expect(lbSrc).toContain("/projects/mock/full.jpeg");
    expect(lbSrc).not.toContain("/thumbs/");
  });
});