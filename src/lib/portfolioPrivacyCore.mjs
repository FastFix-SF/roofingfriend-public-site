/**
 * Shared portfolio privacy logic — imported by portfolioPrivacy.ts and snapshot scripts.
 */

export const STREET_SUFFIX =
  /\b\d{1,6}\s+(?:[NSEW]\s+)?[\w'.-]+(?:\s+[\w'.-]+){0,6}\s+(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\b/i;

export const ORDINAL_STREET =
  /\b\d{1,6}(?:st|nd|rd|th)\s+(?:St|Street|Ave|Avenue|Dr|Drive|Rd|Road)\b/i;

const STREET_SUFFIX_END =
  /\b(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\s*$/i;

const PHONE_PATTERN =
  /(?:\b\d{3}[-.\s)]?\d{3}[-.\s]?\d{4}\b|\(\d{3}\)\s*\d{3}[-.\s]?\d{4})/;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const MONEY_PATTERN = /(?:\$\s*[\d,]+(?:\.\d{2})?|Budget\s*:\s*\$)/i;
const UNIT_PATTERN = /\b(?:Apt|Apartment|Unit|Suite|Ste|#)\s*[#\dA-Za-z-]+/i;
const PERSON_NAME_SKIP = new Set([
  "Metal",
  "Panels",
  "Standing",
  "Seam",
  "Stone",
  "Coated",
  "Flat",
  "Roof",
  "Shingles",
  "Commercial",
  "Residential",
  "TPO",
  "Rooftop",
  "Solar",
  "Bay",
  "Area",
  "San",
  "Francisco",
  "Oakland",
  "Berkeley",
  "California",
  "Union",
  "City",
  "View",
  "Valley",
  "Elementary",
  "Transitional",
  "Kindergarten",
  "Building",
  "Bldg",
  "Amazing",
  "Transformation",
  "Project",
  "Gallery",
]);

export function containsLikelyPersonName(text) {
  const matches = [...text.matchAll(/\b([A-Z][a-z]{2,20})\s+([A-Z][a-z]{2,20})\b/g)];
  return matches.some(([, a, b]) => !PERSON_NAME_SKIP.has(a) && !PERSON_NAME_SKIP.has(b));
}

export function looksLikeStreetAddressTitle(name) {
  if (!name?.trim()) return false;
  const t = name.trim();
  if (/^\d+\s/.test(t)) return true;
  return STREET_SUFFIX.test(t) || ORDINAL_STREET.test(t);
}

export function containsStreetAddress(text) {
  if (!text?.trim()) return false;
  return (
    STREET_SUFFIX.test(text) ||
    ORDINAL_STREET.test(text) ||
    /\b\d{1,6}\s+\w+\s+St\b/i.test(text)
  );
}

/** Person — address (street/phone) or person — city (Jane Doe — Berkeley). */
export function looksLikePersonDashAddress(name) {
  if (!name?.trim()) return false;
  const m = name.trim().match(/^(.+?)\s+-\s+(.+)$/);
  if (!m) return false;
  const left = m[1].trim();
  const right = m[2].trim();

  if (containsStreetAddress(right) || PHONE_PATTERN.test(right) || /^\d/.test(right)) {
    return true;
  }

  const personLike =
    /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}$/.test(left.replace(/\./g, "")) &&
    left.split(/\s+/).length <= 3;
  const cityLike =
    /^[A-Za-z][A-Za-z\s.-]{1,40}$/.test(right) &&
    !containsStreetAddress(right) &&
    !/\d/.test(right) &&
  STREET_SUFFIX_END.test(right) === false;

  return personLike && cityLike;
}

export function shouldReplaceDisplayName(name) {
  if (!name?.trim()) return true;
  return (
    looksLikeStreetAddressTitle(name) ||
    looksLikePersonDashAddress(name) ||
    containsStreetAddress(name)
  );
}

export function isPlausibleCityName(city) {
  if (!city?.trim()) return false;
  const c = city.trim();
  if (/\d/.test(c)) return false;
  if (STREET_SUFFIX_END.test(c)) return false;
  if (containsStreetAddress(c)) return false;
  if (c.length < 2 || c.length > 40) return false;
  return true;
}

export function parseCityFromAddressString(address) {
  if (!address?.trim()) return null;
  const s = address.trim();

  const bullet = s.match(/•\s*([^,•]+)/);
  if (bullet) {
    const part = bullet[1].trim();
    const cityOnly = part.match(/^([A-Za-z][A-Za-z\s.-]+?)(?:\s+California|\s+CA|\s+\d{5})?$/i);
    if (cityOnly) {
      const city = cityOnly[1].trim();
      if (isPlausibleCityName(city)) return city;
    }
  }

  const beforeState = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{1,40}?)\s*,\s*(?:CA|California)\b/i);
  if (beforeState) {
    const city = beforeState[1].trim();
    if (isPlausibleCityName(city)) return city;
  }

  const streetCityZip = s.match(
    /(?:^|[\s,•])\s*([A-Za-z][A-Za-z\s.-]{2,40}),\s*(?:CA|California)\s*\d{5}/i
  );
  if (streetCityZip) {
    const city = streetCityZip[1].trim();
    if (isPlausibleCityName(city)) return city;
  }

  const simpleComma = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (simpleComma) {
    const city = simpleComma[1].trim();
    if (isPlausibleCityName(city) && !/^\d/.test(city)) return city;
  }

  const spacedDash = s.match(/\s+-\s+([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (spacedDash) {
    const city = spacedDash[1].trim();
    if (isPlausibleCityName(city)) return city;
  }

  return null;
}

export function extractAddressPartFromName(name) {
  if (!name) return null;
  const dash = name.indexOf(" - ");
  if (dash >= 0) return name.slice(dash + 3).trim();
  return name;
}

export function inferCityFromProject(project) {
  const fromAddress = parseCityFromAddressString(project.address);
  if (fromAddress) return fromAddress;

  const fromName = parseCityFromAddressString(extractAddressPartFromName(project.name));
  if (fromName) return fromName;

  const name = project.name ?? "";
  const trail = name.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,30})\s*$/);
  if (trail) {
    const city = trail[1].trim();
    if (isPlausibleCityName(city) && !/^\d/.test(city)) return city;
  }

  return null;
}

export function formatMarketingNameFromProject(project) {
  const roof = project.roof_type?.trim() || "Roofing";
  const city = inferCityFromProject(project) || "Bay Area";
  return `${roof}, ${city}`;
}

export function resolvePublicProjectNameFromProject(project) {
  const raw = project.name?.trim() ?? "";
  if (raw && !shouldReplaceDisplayName(raw)) return raw;
  return formatMarketingNameFromProject(project);
}

export function isMarketingStyleTitle(text) {
  if (!text?.trim()) return false;
  const t = text.trim();
  if (/^[A-Za-z][\w\s/&().-]+,\s*[A-Za-z][A-Za-z\s.-]+$/.test(t)) return true;
  return false;
}

export function containsSensitiveMarketingText(text) {
  if (!text?.trim()) return false;
  const t = text.trim();
  if (isMarketingStyleTitle(t)) return false;
  if (/^\d+\s/.test(t)) return true;
  if (containsStreetAddress(t)) return true;
  if (PHONE_PATTERN.test(t)) return true;
  if (EMAIL_PATTERN.test(t)) return true;
  if (MONEY_PATTERN.test(t)) return true;
  if (UNIT_PATTERN.test(t)) return true;
  if (containsLikelyPersonName(t)) return true;
  if (/^\s*[A-Za-z][\w\s.'-]{1,50}\s+-\s+/.test(t) && (PHONE_PATTERN.test(t) || containsStreetAddress(t))) {
    return true;
  }
  if (/\bExt\.?\s*\d+/i.test(t)) return true;
  return false;
}

export function sanitizeMarketingDescription(description) {
  if (!description?.trim()) return null;
  if (containsSensitiveMarketingText(description)) return null;
  return description.trim();
}

export function sanitizeMarketingCaption(caption) {
  if (!caption?.trim()) return null;
  if (containsSensitiveMarketingText(caption)) return null;
  return caption.trim();
}

export function sanitizeSnapshotProject(project) {
  const name = resolvePublicProjectNameFromProject(project);
  return {
    ...project,
    name,
    address: null,
    description: null,
  };
}

export function isUnsafePublicStorageUrl(url) {
  if (!url) return false;
  return url.includes("/object/public/") || url.includes("/render/image/public/");
}

export function stripPhotoStorageUrls(row) {
  const photo_url = isUnsafePublicStorageUrl(row.photo_url) ? "" : row.photo_url ?? "";
  const thumbnail_url =
    row.thumbnail_url && isUnsafePublicStorageUrl(row.thumbnail_url)
      ? null
      : row.thumbnail_url;
  return { ...row, photo_url, thumbnail_url, caption: null };
}

export function photoRowHasDisplayableUrl(row) {
  const full = row.photo_url && !isUnsafePublicStorageUrl(row.photo_url) ? row.photo_url : "";
  const thumb =
    row.thumbnail_url && !isUnsafePublicStorageUrl(row.thumbnail_url) ? row.thumbnail_url : null;
  return Boolean(full || thumb);
}

/** Compare photo maps by displayable URLs only (for refetch dedupe). */
export function photoMapsUrlsEqual(a, b) {
  const keysA = Object.keys(a ?? {}).sort();
  const keysB = Object.keys(b ?? {}).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return false;
    const pa = a[keysA[i]] ?? [];
    const pb = b[keysB[i]] ?? [];
    if (pa.length !== pb.length) return false;
    for (let j = 0; j < pa.length; j++) {
      if (pa[j].photo_url !== pb[j].photo_url || pa[j].thumbnail_url !== pb[j].thumbnail_url) {
        return false;
      }
    }
  }
  return true;
}