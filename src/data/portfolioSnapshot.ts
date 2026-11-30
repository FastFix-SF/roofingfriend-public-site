import snapshot from "./portfolio-snapshot.json";
import {
  sanitizePhotoMapForDisplay,
  sanitizeProjectForPublicDisplay,
  type PortfolioPhoto,
  type PortfolioProject,
} from "@/lib/portfolioMerge";

export type SnapshotProjectRow = PortfolioProject;

export type SnapshotPhotoRow = PortfolioPhoto;

const rawProjects = snapshot.projects as unknown as SnapshotProjectRow[];
const rawPhotos = snapshot.photos as unknown as Record<string, SnapshotPhotoRow[]>;

/** Metadata-only safe view: no public bucket URLs, no street addresses on cards. */
export const snapshotProjects = rawProjects.map(sanitizeProjectForPublicDisplay);
export const snapshotPhotos = sanitizePhotoMapForDisplay(rawPhotos);
export const snapshotProjectIds = new Set(snapshotProjects.map((p) => p.id));
