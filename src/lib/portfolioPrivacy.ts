import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";
import * as core from "@/lib/portfolioPrivacyCore.mjs";

export const parseCityFromAddressString = core.parseCityFromAddressString;
export const inferCity = (project: PortfolioProject) => core.inferCityFromProject(project);
export const looksLikeStreetAddressTitle = core.looksLikeStreetAddressTitle;
export const looksLikePersonDashAddress = core.looksLikePersonDashAddress;
export const containsStreetAddress = core.containsStreetAddress;
export const containsSensitiveMarketingText = core.containsSensitiveMarketingText;
export const formatMarketingName = (project: PortfolioProject) =>
  core.formatMarketingNameFromProject(project);
export const resolvePublicProjectName = (project: PortfolioProject) =>
  core.resolvePublicProjectNameFromProject(project);

export function sanitizeProjectDescription(
  description: string | null | undefined
): string | null {
  return core.sanitizeMarketingDescription(description);
}

export function sanitizePhotoCaption(caption: string | null | undefined): string | null {
  return core.sanitizeMarketingCaption(caption);
}

export function sanitizeProjectForPublicDisplay(
  project: PortfolioProject
): PortfolioProject {
  return {
    ...core.sanitizeSnapshotProject(project),
    description: core.sanitizeMarketingDescription(project.description),
  };
}

export function sanitizePhotoForPrivacy(photo: PortfolioPhoto): PortfolioPhoto {
  return {
    ...photo,
    caption: core.sanitizeMarketingCaption(photo.caption),
  };
}

export function portfolioPhotoAltText(
  project: PortfolioProject,
  photo: PortfolioPhoto
): string {
  const caption = core.sanitizeMarketingCaption(photo.caption);
  if (
    caption &&
    !/^(before|after|photo|image)(?:[\s_-]*\d+)?[.!]?$/i.test(caption)
  ) {
    return caption;
  }

  const label = core.resolvePublicProjectNameFromProject(project);
  const roof = project.roof_type?.trim();
  const subject = roof ? `${roof} roofing` : "Roofing work";

  if (photo.photo_tag === "before") {
    return `Existing roof before roofing work — ${label}`;
  }
  return photo.photo_tag === "after"
    ? `${subject} after completion — ${label}`
    : `${subject} — ${label}`;
}

export { photoMapsUrlsEqual } from "@/lib/portfolioPrivacyCore.mjs";