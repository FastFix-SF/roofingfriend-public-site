import { snapshotPhotos, snapshotProjects } from "@/data/portfolioSnapshot";
import {
  mergePhotoMaps,
  mergePortfolioProjects,
  splitFeaturedAndRegular,
  type PortfolioPhoto,
  type PortfolioProject,
} from "@/lib/portfolioMerge";

export type PortfolioViewState = {
  projects: PortfolioProject[];
  featured: PortfolioProject[];
  photoMap: Record<string, PortfolioPhoto[]>;
};

export function buildPortfolioViewFromApi(
  apiProjects: PortfolioProject[],
  apiPhotos: Record<string, PortfolioPhoto[]>
): PortfolioViewState {
  const mergedProjects = mergePortfolioProjects(snapshotProjects, apiProjects);
  const { featured, regular } = splitFeaturedAndRegular(mergedProjects);
  return {
    projects: regular,
    featured,
    photoMap: mergePhotoMaps(snapshotPhotos, apiPhotos),
  };
}

/** When get-portfolio fails: safe snapshot metadata only (no public image URLs). */
export function buildPortfolioViewOnApiFailure(): PortfolioViewState {
  const { featured, regular } = splitFeaturedAndRegular(snapshotProjects);
  return {
    projects: regular,
    featured,
    photoMap: snapshotPhotos,
  };
}