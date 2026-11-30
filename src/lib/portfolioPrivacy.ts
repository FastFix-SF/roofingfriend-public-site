import type { PortfolioPhoto, PortfolioProject } from "@/lib/portfolioTypes";

const STREET_SUFFIX =
  /\b\d{1,6}\s+(?:[NSEW]\s+)?[\w'.-]+(?:\s+[\w'.-]+){0,6}\s+(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\b/i;

const PERSON_DASH_ADDRESS = /^[A-Za-z][A-Za-z\s.'-]{1,60}\s*-\s*.+\d/;

const ORDINAL_STREET =
  /\b\d{1,6}(?:st|nd|rd|th)\s+(?:St|Street|Ave|Avenue|Dr|Drive|Rd|Road)\b/i;

/** Leading street number title (e.g. "138 Gilmartin Dr"). */
export function looksLikeStreetAddressTitle(name: string | null | undefined): boolean {
  if (!name?.trim()) return false;
  const t = name.trim();
  if (/^\d+\s/.test(t)) return true;
  return STREET_SUFFIX.test(t) || ORDINAL_STREET.test(t);
}

export function looksLikePersonDashAddress(name: string | null | undefined): boolean {
  if (!name?.trim()) return false;
  return PERSON_DASH_ADDRESS.test(name.trim());
}

export function containsStreetAddress(text: string | null | undefined): boolean {
  if (!text?.trim()) return false;
  return (
    STREET_SUFFIX.test(text) ||
    ORDINAL_STREET.test(text) ||
    /\b\d{1,6}\s+\w+\s+St\b/i.test(text)
  );
}

export function shouldReplaceDisplayName(name: string | null | undefined): boolean {
  if (!name?.trim()) return true;
  return (
    looksLikeStreetAddressTitle(name) ||
    looksLikePersonDashAddress(name) ||
    containsStreetAddress(name)
  );
}

function extractAddressPartFromName(name: string | null | undefined): string | null {
  if (!name) return null;
  const dash = name.indexOf(" - ");
  if (dash >= 0) return name.slice(dash + 3).trim();
  return name;
}

/** Parse a city from a free-form address string (never shown on the public site). */
export function parseCityFromAddressString(
  address: string | null | undefined
): string | null {
  if (!address?.trim()) return null;
  const s = address.trim();

  const beforeState = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{1,40}?)\s*,\s*(?:CA|California)\b/i);
  if (beforeState) return beforeState[1].trim();

  const simpleComma = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (simpleComma && !/^\d/.test(simpleComma[1])) return simpleComma[1].trim();

  const bullet = s.match(/•\s*([^,•]+)/);
  if (bullet) {
    const part = bullet[1].trim();
    const cityOnly = part.match(/^([A-Za-z][A-Za-z\s.-]+?)(?:\s+California|\s+CA|\s+\d{5})?$/i);
    if (cityOnly) return cityOnly[1].trim();
  }

  const dashCity = s.match(/-\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (dashCity) return dashCity[1].trim();

  return null;
}

export function inferCity(project: PortfolioProject): string | null {
  const fromAddress = parseCityFromAddressString(project.address);
  if (fromAddress) return fromAddress;

  const fromName = parseCityFromAddressString(extractAddressPartFromName(project.name));
  if (fromName) return fromName;

  const name = project.name ?? "";
  const trail = name.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,30})\s*$/);
  if (trail && !/^\d/.test(trail[1])) return trail[1].trim();

  return null;
}

export function formatMarketingName(project: PortfolioProject): string {
  const roof = project.roof_type?.trim() || "Roofing";
  const city = inferCity(project) || "Bay Area";
  return `${roof}, ${city}`;
}

export function resolvePublicProjectName(project: PortfolioProject): string {
  const raw = project.name?.trim() ?? "";
  if (raw && !shouldReplaceDisplayName(raw)) return raw;
  return formatMarketingName(project);
}

export function sanitizeProjectDescription(
  description: string | null | undefined
): string | null {
  if (!description?.trim()) return null;
  if (containsStreetAddress(description)) return null;
  return description.trim();
}

export function sanitizePhotoCaption(caption: string | null | undefined): string | null {
  if (!caption?.trim()) return null;
  if (containsStreetAddress(caption)) return null;
  return caption.trim();
}

export function sanitizeProjectForPublicDisplay(
  project: PortfolioProject
): PortfolioProject {
  return {
    ...project,
    name: resolvePublicProjectName(project),
    address: null,
    description: sanitizeProjectDescription(project.description),
  };
}

export function sanitizePhotoForPrivacy(photo: PortfolioPhoto): PortfolioPhoto {
  return {
    ...photo,
    caption: sanitizePhotoCaption(photo.caption),
  };
}

/** Safe alt text for portfolio images — no street tokens. */
export function portfolioPhotoAltText(
  project: PortfolioProject,
  photo: PortfolioPhoto
): string {
  const caption = sanitizePhotoCaption(photo.caption);
  if (
    caption &&
    !/^(before|after|photo|image)(?:[\s_-]*\d+)?[.!]?$/i.test(caption)
  ) {
    return caption;
  }

  const label = resolvePublicProjectName(project);
  const roof = project.roof_type?.trim();
  const subject = roof ? `${roof} roofing` : "Roofing work";

  if (photo.photo_tag === "before") {
    return `Existing roof before roofing work — ${label}`;
  }
  return photo.photo_tag === "after"
    ? `${subject} after completion — ${label}`
    : `${subject} — ${label}`;
}