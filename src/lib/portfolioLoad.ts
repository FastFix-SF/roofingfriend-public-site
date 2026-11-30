import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";
import { photoMapsUrlsEqual } from "@/lib/portfolioPrivacyCore.mjs";

/** Clear the portfolio grid skeleton when this fetch generation is still current. */
export function shouldClearPortfolioLoading(
  requestGeneration: number,
  currentGeneration: number
): boolean {
  return requestGeneration === currentGeneration;
}

/** End the grid skeleton when the non-silent loading owner finishes (even if a newer silent gen exists). */
export function shouldEndPortfolioLoading(
  requestGeneration: number,
  loadingOwnerGeneration: number,
  _currentGeneration: number,
  opts?: { silent?: boolean }
): boolean {
  if (opts?.silent) return false;
  return requestGeneration === loadingOwnerGeneration;
}

export type PortfolioViewLists = {
  projects: PortfolioProject[];
  featured: PortfolioProject[];
  photoMap: Record<string, PortfolioPhoto[]>;
};

export function portfolioProjectRowEqual(
  a: PortfolioProject,
  b: PortfolioProject
): boolean {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.is_featured === b.is_featured &&
    (a.roof_type ?? null) === (b.roof_type ?? null) &&
    (a.project_category ?? null) === (b.project_category ?? null) &&
    (a.project_type ?? null) === (b.project_type ?? null)
  );
}

export function portfolioListsEqual(
  a: PortfolioProject[],
  b: PortfolioProject[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!portfolioProjectRowEqual(a[i], b[i])) return false;
  }
  return true;
}

export function portfolioViewEqual(a: PortfolioViewLists, b: PortfolioViewLists): boolean {
  return (
    portfolioListsEqual(a.projects, b.projects) &&
    portfolioListsEqual(a.featured, b.featured) &&
    photoMapsUrlsEqual(a.photoMap, b.photoMap)
  );
}