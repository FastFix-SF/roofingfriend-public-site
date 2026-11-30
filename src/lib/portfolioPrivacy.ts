import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";
import * as core from "@/lib/portfolioPrivacyCore.mjs";

export const sanitizePublicRoofType = core.sanitizePublicRoofType;

export const parseCityFromAddressString = core.parseCityFromAddressString;
export const inferCity = (project: PortfolioProject) => core.inferCityFromProject(project);
export const looksLikeStreetAddressTitle = core.looksLikeStreetAddressTitle;
export const looksLikePersonDashAddress = core.looksLikePersonDashAddress;
export const looksLikePersonCommaCity = core.looksLikePersonCommaCity;
export const containsStreetAddress = core.containsStreetAddress;
export const containsSensitiveMarketingText = core.containsSensitiveMarketingText;
export const formatMarketingName = (project: PortfolioProject) =>
  core.formatMarketingNameFromProject(project);
export const resolvePublicProjectName = (project: PortfolioProject) =>
  core.resolvePublicProjectNameFromProject(project);

export function sanitizeProjectDescription(
  _description: string | null | undefined
): string | null {
  return null;
}

export function sanitizePhotoCaption(_caption: string | null | undefined): string | null {
  return null;
}

export function sanitizeProjectForPublicDisplay(
  project: PortfolioProject
): PortfolioProject {
  return core.sanitizeSnapshotProject(project);
}

export function sanitizePhotoForPrivacy(photo: PortfolioPhoto): PortfolioPhoto {
  return { ...photo, caption: null };
}

export function portfolioPhotoAltText(
  project: PortfolioProject,
  photo: PortfolioPhoto
): string {
  const label = core.resolvePublicProjectNameFromProject(project);
  const roof = core.sanitizePublicRoofType(project.roof_type);
  const subject =
    roof !== core.DEFAULT_PUBLIC_ROOF_LABEL ? `${roof} roofing` : "Roofing project";

  if (photo.photo_tag === "before") {
    return `Existing roof before roofing work — ${label}`;
  }
  return photo.photo_tag === "after"
    ? `${subject} after completion — ${label}`
    : `${subject} — ${label}`;
}

export { photoMapsUrlsEqual } from "@/lib/portfolioPrivacyCore.mjs";