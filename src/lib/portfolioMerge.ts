/**
 * Portfolio data from get-portfolio must win over the frozen snapshot.
 * Public storage URLs on the private project-photos bucket must never reach <img src>.
 */

export type PortfolioProject = {
  id: string;
  name: string;
  address: string | null;
  description: string | null;
  project_type: string | null;
  project_category: string | null;
  roof_type: string | null;
  is_public: boolean | null;
  is_featured: boolean | null;
  created_at: string;
};

export type PortfolioPhoto = {
  id: string;
  project_id: string;
  photo_url: string;
  thumbnail_url: string | null;
  caption: string | null;
  photo_tag: "before" | "after" | null;
  is_highlighted_before: boolean | null;
  is_highlighted_after: boolean | null;
  uploaded_at: string;
};

const PUBLIC_PROJECT_PHOTOS = "/object/public/project-photos/";

export function isPublicProjectPhotosUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes(PUBLIC_PROJECT_PHOTOS);
}

/** Leading street number — snapshot titles must not be shown as public card labels when API is absent. */
export function looksLikeStreetAddressTitle(name: string | null | undefined): boolean {
  if (!name?.trim()) return false;
  return /^\d+\s/.test(name.trim());
}

export function sanitizePhotoForDisplay(photo: PortfolioPhoto): PortfolioPhoto {
  const photo_url = isPublicProjectPhotosUrl(photo.photo_url) ? "" : photo.photo_url;
  const thumbnail_url =
    photo.thumbnail_url && isPublicProjectPhotosUrl(photo.thumbnail_url)
      ? null
      : photo.thumbnail_url;
  return { ...photo, photo_url, thumbnail_url };
}

export function photoDisplaySrc(photo: PortfolioPhoto): string | null {
  const candidate = photo.thumbnail_url || photo.photo_url;
  if (!candidate || isPublicProjectPhotosUrl(candidate)) return null;
  return candidate;
}

export function photoHasDisplayableImage(photo: PortfolioPhoto): boolean {
  return photoDisplaySrc(photo) !== null;
}

export function sanitizePhotoMapForDisplay(
  map: Record<string, PortfolioPhoto[]>
): Record<string, PortfolioPhoto[]> {
  const out: Record<string, PortfolioPhoto[]> = {};
  for (const [projectId, photos] of Object.entries(map)) {
    const sanitized = photos.map(sanitizePhotoForDisplay).filter(photoHasDisplayableImage);
    if (sanitized.length) out[projectId] = sanitized;
  }
  return out;
}

/**
 * API photos replace snapshot rows per project id; spread order gives API precedence on duplicate keys.
 */
export function mergePhotoMaps(
  snapshot: Record<string, PortfolioPhoto[]>,
  api: Record<string, PortfolioPhoto[]>
): Record<string, PortfolioPhoto[]> {
  const base = sanitizePhotoMapForDisplay(snapshot);
  const merged: Record<string, PortfolioPhoto[]> = { ...base };

  for (const [projectId, apiPhotos] of Object.entries(api)) {
    const sanitized = apiPhotos.map(sanitizePhotoForDisplay).filter(photoHasDisplayableImage);
    if (sanitized.length) merged[projectId] = sanitized;
    else delete merged[projectId];
  }
  return merged;
}

export function sanitizeProjectForPublicDisplay(project: PortfolioProject): PortfolioProject {
  return { ...project, address: null };
}

/**
 * Preserve snapshot ordering for known ids; overlay API fields; append CRM-only projects.
 */
export function mergePortfolioProjects(
  snapshot: PortfolioProject[],
  api: PortfolioProject[]
): PortfolioProject[] {
  const apiById = new Map(api.map((p) => [p.id, sanitizeProjectForPublicDisplay(p)]));
  const seen = new Set<string>();
  const merged: PortfolioProject[] = [];

  for (const snap of snapshot) {
    const fromApi = apiById.get(snap.id);
    merged.push(fromApi ?? sanitizeProjectForPublicDisplay(snap));
    seen.add(snap.id);
  }

  for (const p of api) {
    if (!seen.has(p.id)) merged.push(sanitizeProjectForPublicDisplay(p));
  }

  return merged;
}

export function splitFeaturedAndRegular(projects: PortfolioProject[]): {
  featured: PortfolioProject[];
  regular: PortfolioProject[];
} {
  const featured = projects.filter((p) => p.is_featured).slice(0, 3);
  const featuredIds = new Set(featured.map((p) => p.id));
  const regular = projects.filter((p) => !featuredIds.has(p.id));
  return { featured, regular };
}

/** Returns true if any url in the map would be unsafe in an img src. */
export function photoMapHasPublicUrls(map: Record<string, PortfolioPhoto[]>): boolean {
  for (const photos of Object.values(map)) {
    for (const photo of photos) {
      if (
        isPublicProjectPhotosUrl(photo.photo_url) ||
        isPublicProjectPhotosUrl(photo.thumbnail_url)
      ) {
        return true;
      }
    }
  }
  return false;
}

/** Collect every url that would be used for rendering from a photo map. */
export function collectDisplayUrls(map: Record<string, PortfolioPhoto[]>): string[] {
  const urls: string[] = [];
  for (const photos of Object.values(map)) {
    for (const photo of photos) {
      const src = photoDisplaySrc(photo);
      if (src) urls.push(src);
    }
  }
  return urls;
}