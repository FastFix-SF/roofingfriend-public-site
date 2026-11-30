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

const US_STATE_CODES = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS",
  "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY",
  "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV",
  "WI", "WY", "DC",
]);

const BLOCKED_CITY_TOKENS = new Set([
  "US",
  "USA",
  "UNITED",
  "STATES",
  "CALIFORNIA",
  "WASHINGTON",
  ...US_STATE_CODES,
]);

const ALLOWED_ROOF_TYPES = new Map([
  ["standing seam", "Standing Seam"],
  ["standing_seam", "Standing Seam"],
  ["metal panels", "Metal Panels"],
  ["metal_panels", "Metal Panels"],
  ["stone coated", "Stone Coated"],
  ["stone_coated", "Stone Coated"],
  ["shingles", "Shingles"],
  ["flat roof", "Flat Roof"],
  ["flat_roof", "Flat Roof"],
  ["tpo", "TPO"],
  ["rooftop", "Rooftop"],
]);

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
  "Roofing",
]);

const VA_INSTITUTIONAL =
  /\bVA\s+(?:Seattle|Medical|Hospital|Spinal|Regional|Healthcare|Health|Clinic|Affairs|Plaza)\b/i;

const GEO_CITY_WORD =
  /\b(Valley|City|Canyon|Beach|Hills|Grove|Park|View|Ridge|Harbor|Springs|Island|Heights|Hill|Gate|Creek|Woods|Linda|Mateo|Ramon|Bruno|Carlos|Francisco|Angeles|Diego|Jose|Oakland|Berkeley|Seattle|Helena)\b/i;

export function sanitizePublicRoofType(roofType) {
  if (!roofType?.trim()) return "Roofing";
  const raw = roofType.trim();
  const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const spaced = raw.toLowerCase();
  if (ALLOWED_ROOF_TYPES.has(spaced)) return ALLOWED_ROOF_TYPES.get(spaced);
  if (ALLOWED_ROOF_TYPES.has(key)) return ALLOWED_ROOF_TYPES.get(key);
  return "Roofing";
}

export function containsLikelyPersonName(text) {
  const matches = [...text.matchAll(/\b([A-Z][a-z]{2,20})\s+([A-Z][a-z]{2,20})\b/g)];
  return matches.some(([, a, b]) => !PERSON_NAME_SKIP.has(a) && !PERSON_NAME_SKIP.has(b));
}

export function looksLikeInitialsPersonName(text) {
  const t = text.trim();
  if (/^VA\s+[A-Z][a-z]+\b/.test(t)) {
    return !VA_INSTITUTIONAL.test(t);
  }
  if (/^[A-Z]\.?\s+[A-Z][a-z]+\b/.test(t)) {
    if (/^St\.?\s+[A-Za-z]/i.test(t)) return false;
    return true;
  }
  return false;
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

export function looksLikePersonCommaCity(name) {
  const m = name.trim().match(/^([A-Za-z][\w\s.'-]+)\s*,\s*([A-Za-z][A-Za-z\s.-]+)$/);
  if (!m) return false;
  const left = m[1].trim();
  const right = titleCaseCity(m[2].trim());
  if (!isPlausibleCityName(right)) return false;
  const roofLike = left.split(/\s+/).every((w) => PERSON_NAME_SKIP.has(w));
  if (roofLike) return false;
  return containsLikelyPersonName(left) || looksLikeInitialsPersonName(left);
}

export function isValidMarketingProjectTitle(name) {
  const parts = name.split(/,\s*/);
  if (parts.length !== 2) return false;
  const roof = parts[0].trim();
  const city = titleCaseCity(parts[1].trim());
  if (!isPlausibleCityName(city)) return false;
  if (containsLikelyPersonName(roof) || looksLikeInitialsPersonName(roof)) return false;
  if (looksLikeStreetAddressTitle(roof) || containsStreetAddress(roof)) return false;
  const canonicalRoof = sanitizePublicRoofType(roof);
  if (canonicalRoof === "Roofing" && roof.toLowerCase() !== "roofing") return false;
  return true;
}

export function isKnownSafeInstitutionalTitle(name) {
  const t = name.trim();
  if (!/^VA\s+/i.test(t)) return false;
  if (!VA_INSTITUTIONAL.test(t)) return false;
  if (containsStreetAddress(t) || PHONE_PATTERN.test(t) || EMAIL_PATTERN.test(t)) return false;
  if (MONEY_PATTERN.test(t) || UNIT_PATTERN.test(t) || /^\d+\s/.test(t)) return false;
  if (/\bExt\.?\s*\d+/i.test(t)) return false;
  return true;
}

export function shouldReplaceDisplayName(name) {
  if (!name?.trim()) return true;
  return (
    looksLikeStreetAddressTitle(name) ||
    looksLikePersonDashAddress(name) ||
    looksLikePersonCommaCity(name) ||
    containsStreetAddress(name) ||
    looksLikeInitialsPersonName(name)
  );
}

export function isPlausibleCityName(city) {
  if (!city?.trim()) return false;
  const c = city.trim().replace(/^\.\s*/, "").replace(/\s+/g, " ");
  if (/,/.test(c)) return false;
  if (containsLikelyPersonName(c) && !GEO_CITY_WORD.test(c)) return false;
  if (looksLikeInitialsPersonName(c)) return false;
  if (/\d/.test(c)) return false;
  if (STREET_SUFFIX_END.test(c)) return false;
  if (containsStreetAddress(c)) return false;
  if (c.length < 2 || c.length > 40) return false;
  const tokens = c.split(/\s+/);
  if (tokens.every((tok) => BLOCKED_CITY_TOKENS.has(tok.toUpperCase()))) return false;
  if (BLOCKED_CITY_TOKENS.has(c.toUpperCase())) return false;
  return true;
}

const STREET_SUFFIX_TOKEN =
  /\b(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\b/gi;

export function titleCaseCity(city) {
  return city
    .trim()
    .replace(/^\.\s*/, "")
    .split(/\s+/)
    .map((w) => {
      if (/^st\.?$/i.test(w)) return w.toLowerCase() === "st." ? "St." : "St";
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

function isSaintStToken(text, match) {
  if (!/^st\.?$/i.test(match[0])) return false;
  const before = text.slice(0, match.index).trim();
  const after = text.slice(match.index + match[0].length).trim().replace(/^,\s*/, "");
  if (!after) return false;
  const priorStAsStreet = /\bSt\.?\s*$/i.test(before);
  if (priorStAsStreet) return false;
  const priorRealStreet =
    /\b\d+\s/.test(before) ||
    /\b(Ave|Avenue|Rd|Road|Dr|Drive|Way|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle|Street)\b/i.test(
      before
    );
  if (priorRealStreet && /,/.test(before)) return true;
  if (priorRealStreet) return false;
  return /^[A-Za-z]/.test(after);
}

export function extractCityAfterLastStreetSuffix(text) {
  const matches = [...text.matchAll(STREET_SUFFIX_TOKEN)];
  const real = [];
  for (const m of matches) {
    if (isSaintStToken(text, m)) continue;
    real.push(m);
  }
  if (real.length >= 2 && /^st\.?$/i.test(real[real.length - 1][0])) {
    const tail = real[real.length - 1];
    const beforeTail = text.slice(0, tail.index).trim();
    const afterTail = text
      .slice(tail.index + tail[0].length)
      .trim()
      .replace(/^,\s*/, "")
      .replace(/^\.\s*/, "")
      .trim();
    if (/^[A-Za-z][A-Za-z.-]+$/.test(afterTail) && /\bSt\.?\s*$/i.test(beforeTail)) {
      real.pop();
    }
  }
  if (!real.length) return null;
  const last = real[real.length - 1];
  const before = text.slice(0, last.index).trim();
  let after = text
    .slice(last.index + last[0].length)
    .trim()
    .replace(/^,\s*/, "")
    .replace(/^\.\s*/, "")
    .trim();
  if (/^st\.?$/i.test(last[0]) && /^[A-Za-z][A-Za-z.-]+$/.test(after)) {
    if (
      /\b(Ave|Avenue|Rd|Road|Dr|Drive|Way|Blvd|Ln|Lane|Street)\b/i.test(before) &&
      !/\bSt\.?\s*$/i.test(before)
    ) {
      after = `St ${after}`;
    }
  }
  after = peelStateZipFromCityFragment(after);
  if (after && isPlausibleCityName(after)) return titleCaseCity(after);
  return null;
}

function peelStateZipFromCityFragment(fragment) {
  if (!fragment?.trim()) return "";
  let s = fragment.trim().replace(/^,\s*/, "");
  const stateMatch = s.match(
    /^(.*?)(?:,\s*(?:CA|California|WA|Washington|[A-Z]{2}))(?:\s*,?\s*\d{5}(?:-\d{4})?)?\s*$/i
  );
  if (stateMatch) s = stateMatch[1].trim();
  return s;
}

function stripCountrySuffix(s) {
  return s.trim().replace(/,\s*US(A)?\s*$/i, "");
}

function inferCityFromBeforeState(beforeState) {
  const fromStreet = extractCityAfterLastStreetSuffix(beforeState);
  if (fromStreet) return fromStreet;

  const withoutNumber = beforeState.replace(/^\d+\s+[\w\s'.-]+?\s+(?=[A-Za-z])/u, "").trim();
  if (withoutNumber && isPlausibleCityName(withoutNumber)) return titleCaseCity(withoutNumber);

  const parts = beforeState.split(/\s*,\s*/);
  for (let i = parts.length - 1; i >= 0; i--) {
    const candidate = titleCaseCity(parts[i].trim());
    if (isPlausibleCityName(candidate)) return candidate;
  }

  if (isPlausibleCityName(beforeState)) return titleCaseCity(beforeState);

  return null;
}

export function parseCityFromAddressString(address) {
  if (!address?.trim()) return null;
  let s = stripCountrySuffix(address);

  const bullet = s.match(/•\s*([^,•]+)/);
  if (bullet) {
    const part = bullet[1].trim();
    const cityOnly = part.match(/^([A-Za-z][A-Za-z\s.-]+?)(?:\s+California|\s+CA|\s*,?\s*\d{5})?$/i);
    if (cityOnly) {
      const city = titleCaseCity(cityOnly[1].trim());
      if (isPlausibleCityName(city)) return city;
    }
  }

  const withZip = s.match(
    /^(.*?),?\s*(CA|California|WA|Washington|[A-Z]{2})\s*,?\s*(\d{5})(?:-\d{4})?\s*(?:,\s*(?:US|USA))?\s*$/i
  );
  if (withZip) {
    const beforeState = withZip[1].trim();
    const fromBefore = inferCityFromBeforeState(beforeState);
    if (fromBefore) return fromBefore;
  }

  const stateOnly = s.match(/^(.*?),\s*(CA|California|WA|Washington|[A-Z]{2})\s*$/i);
  if (stateOnly) {
    const fromBefore = inferCityFromBeforeState(stateOnly[1].trim());
    if (fromBefore) return fromBefore;
  }

  const simpleComma = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (simpleComma) {
    const city = titleCaseCity(simpleComma[1].trim());
    if (isPlausibleCityName(city) && !/^\d/.test(city)) return city;
  }

  const spacedDash = s.match(/\s+-\s+([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (spacedDash) {
    const city = titleCaseCity(spacedDash[1].trim());
    if (isPlausibleCityName(city)) return city;
  }

  const inline = extractCityAfterLastStreetSuffix(s);
  if (inline) return inline;

  if (isPlausibleCityName(s)) return titleCaseCity(s);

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

  const rawName = project.name?.trim() ?? "";
  const nameLooksLikePerson =
    looksLikePersonCommaCity(rawName) || looksLikeInitialsPersonName(rawName);

  if (!nameLooksLikePerson) {
    const fromName = parseCityFromAddressString(extractAddressPartFromName(project.name));
    if (fromName) return fromName;

    const dashRight = extractAddressPartFromName(project.name);
    if (dashRight && !containsStreetAddress(dashRight) && !PHONE_PATTERN.test(dashRight)) {
      const bare = dashRight.split(/,\s*/)[0].trim();
      if (isPlausibleCityName(bare)) return titleCaseCity(bare);
    }
  }

  return null;
}

export function formatMarketingNameFromProject(project) {
  const roof = sanitizePublicRoofType(project.roof_type);
  const city = inferCityFromProject(project) || "Bay Area";
  return `${roof}, ${city}`;
}

export function resolvePublicProjectNameFromProject(project) {
  const raw = project.name?.trim() ?? "";
  const marketing = formatMarketingNameFromProject(project);
  if (!raw) return marketing;
  if (isKnownSafeInstitutionalTitle(raw)) return raw;
  if (looksLikePersonCommaCity(raw) || shouldReplaceDisplayName(raw)) return marketing;
  if (isValidMarketingProjectTitle(raw)) return raw;
  return marketing;
}

export function containsSensitiveMarketingText(text) {
  if (!text?.trim()) return false;
  const t = text.trim();
  if (/^\d+\s/.test(t)) return true;
  if (containsStreetAddress(t)) return true;
  if (PHONE_PATTERN.test(t)) return true;
  if (EMAIL_PATTERN.test(t)) return true;
  if (MONEY_PATTERN.test(t)) return true;
  if (UNIT_PATTERN.test(t)) return true;
  if (containsLikelyPersonName(t)) return true;
  if (looksLikeInitialsPersonName(t)) return true;
  if (/^\s*[A-Za-z][\w\s.'-]{1,50}\s+-\s+/.test(t) && (PHONE_PATTERN.test(t) || containsStreetAddress(t))) {
    return true;
  }
  if (/\bExt\.?\s*\d+/i.test(t)) return true;
  return false;
}

export function sanitizeMarketingDescription(_description) {
  return null;
}

export function sanitizeMarketingCaption(_caption) {
  return null;
}

export function sanitizeSnapshotProject(project) {
  const roof_type = sanitizePublicRoofType(project.roof_type);
  const name = resolvePublicProjectNameFromProject({ ...project, roof_type });
  return {
    ...project,
    roof_type,
    name,
    address: null,
    description: null,
  };
}

export function isUnsafePublicStorageUrl(url) {
  if (!url) return false;
  return url.includes("/object/public/") || url.includes("/render/image/public/");
}

export function isNonPortableStorageUrl(url) {
  if (!url) return false;
  return (
    isUnsafePublicStorageUrl(url) ||
    url.includes("/object/sign/") ||
    url.includes("/render/image/sign/")
  );
}

export function stripPhotoStorageUrls(row) {
  const photo_url = isNonPortableStorageUrl(row.photo_url) ? "" : row.photo_url ?? "";
  const thumbnail_url =
    row.thumbnail_url && isNonPortableStorageUrl(row.thumbnail_url) ? null : row.thumbnail_url;
  return { ...row, photo_url, thumbnail_url, caption: null };
}

export function photoRowHasDisplayableUrl(row) {
  const full = row.photo_url && !isNonPortableStorageUrl(row.photo_url) ? row.photo_url : "";
  const thumb =
    row.thumbnail_url && !isNonPortableStorageUrl(row.thumbnail_url) ? row.thumbnail_url : null;
  return Boolean(full || thumb);
}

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