/**
 * Portfolio data from get-portfolio must win over the frozen snapshot.
 * Public storage URLs on the private project-photos bucket must never reach <img src>.
 */

import {
  sanitizePhotoForPrivacy,
  sanitizeProjectForPublicDisplay,
} from "@/lib/portfolioPrivacy";
import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";

export type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";

export { sanitizeProjectForPublicDisplay } from "@/lib/portfolioPrivacy";

export function isPublicProjectPhotosUrl(url: string | null | undefined): boolean {
  return isUnsafePublicStorageUrl(url);
}

/** Any Supabase public object or render URL must not be used in img src. */
export function isUnsafePublicStorageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes("/object/public/") || url.includes("/render/image/public/");
}

export function sanitizePhotoForDisplay(photo: PortfolioPhoto): PortfolioPhoto {
  const privacy = sanitizePhotoForPrivacy(photo);
  const photo_url = isUnsafePublicStorageUrl(privacy.photo_url) ? "" : privacy.photo_url;
  const thumbnail_url =
    privacy.thumbnail_url && isUnsafePublicStorageUrl(privacy.thumbnail_url)
      ? null
      : privacy.thumbnail_url;
  return { ...privacy, photo_url, thumbnail_url };
}

/** Card / grid thumbnails — prefer thumbnail_url. */
export function photoThumbnailSrc(photo: PortfolioPhoto): string | null {
  const thumb = photo.thumbnail_url;
  if (thumb && !isUnsafePublicStorageUrl(thumb)) return thumb;
  const full = photo.photo_url;
  if (full && !isUnsafePublicStorageUrl(full)) return full;
  return null;
}

/** Lightbox / comparison — prefer full photo_url. */
export function photoFullSizeSrc(photo: PortfolioPhoto): string | null {
  const full = photo.photo_url;
  if (full && !isUnsafePublicStorageUrl(full)) return full;
  const thumb = photo.thumbnail_url;
  if (thumb && !isUnsafePublicStorageUrl(thumb)) return thumb;
  return null;
}

/** @deprecated use photoThumbnailSrc */
export function photoDisplaySrc(photo: PortfolioPhoto): string | null {
  return photoThumbnailSrc(photo);
}

export function photoHasDisplayableImage(photo: PortfolioPhoto): boolean {
  return photoThumbnailSrc(photo) !== null;
}

export function sanitizePhotoMapForDisplay(
  map: Record<string, PortfolioPhoto[]>
): Record<string, PortfolioPhoto[]> {
  const out: Record<string, PortfolioPhoto[]> = {};
  for (const [projectId, photos] of Object.entries(map)) {
    const sanitized = photos
      .map(sanitizePhotoForDisplay)
      .filter(photoHasDisplayableImage);
    if (sanitized.length) out[projectId] = sanitized;
  }
  return out;
}

export function mergePhotoMaps(
  snapshot: Record<string, PortfolioPhoto[]>,
  api: Record<string, PortfolioPhoto[]>
): Record<string, PortfolioPhoto[]> {
  const base = sanitizePhotoMapForDisplay(snapshot);
  const merged: Record<string, PortfolioPhoto[]> = { ...base };

  for (const [projectId, apiPhotos] of Object.entries(api)) {
    const sanitized = apiPhotos
      .map(sanitizePhotoForDisplay)
      .filter(photoHasDisplayableImage);
    if (sanitized.length) merged[projectId] = sanitized;
    else delete merged[projectId];
  }
  return merged;
}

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

export function photoMapHasPublicUrls(map: Record<string, PortfolioPhoto[]>): boolean {
  for (const photos of Object.values(map)) {
    for (const photo of photos) {
      if (
        isUnsafePublicStorageUrl(photo.photo_url) ||
        isUnsafePublicStorageUrl(photo.thumbnail_url)
      ) {
        return true;
      }
    }
  }
  return false;
}

export function collectDisplayUrls(map: Record<string, PortfolioPhoto[]>): string[] {
  const urls: string[] = [];
  for (const photos of Object.values(map)) {
    for (const photo of photos) {
      const src = photoThumbnailSrc(photo);
      if (src) urls.push(src);
    }
  }
  return urls;
}