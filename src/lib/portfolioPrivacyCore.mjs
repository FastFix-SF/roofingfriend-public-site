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

export const DEFAULT_PUBLIC_ROOF_LABEL = "Roofing Project";
export const DEFAULT_PUBLIC_CITY_LABEL = "Bay Area";

/** Exact CRM titles that may ship unchanged on the public portfolio. */
export const KNOWN_SAFE_TITLES = new Set([
  "VA Seattle Spinal – Roof Replacement & Plaza TPO Waterproofing",
]);

/** Canonical city labels — nested shorter names are dropped when inside a longer match. */
export const ALLOWED_CITIES = [
  "South San Francisco",
  "East Palo Alto",
  "Los Altos Hills",
  "San Francisco",
  "Portola Valley",
  "Castro Valley",
  "American Canyon",
  "Corte Madera",
  "Los Altos",
  "Santa Clara",
  "Palo Alto",
  "San Carlos",
  "St Helena",
  "Daly City",
  "Foster City",
  "El Cerrito",
  "Moss Beach",
  "San Mateo",
  "Union City",
  "Oakland",
  "Berkeley",
  "Hayward",
  "Pleasanton",
  "Belmont",
  "San Jose",
  "Seattle",
  "Tiburon",
  "Cupertino",
  "Mendocino",
  "Alameda",
  "Tracy",
  "Newark",
  "Sausalito",
  "Woodacre",
  "Hillsborough",
  "Montara",
  "Kentfield",
  "Marina",
  "Pacifica",
  "Redwood City",
  "Lafayette",
  "Walnut Creek",
  "Danville",
  "Dublin",
  "Fremont",
  "Livermore",
  "Millbrae",
  "San Rafael",
  "San Leandro",
  "San Lorenzo",
  "Vallejo",
  "Burlingame",
  "Half Moon Bay",
];

const ALLOWED_CITIES_SORTED = [...ALLOWED_CITIES].sort((a, b) => b.length - a.length);

const ALLOWED_ROOF_LABELS = new Set([...ALLOWED_ROOF_TYPES.values(), DEFAULT_PUBLIC_ROOF_LABEL]);

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cityPatternSource(city) {
  if (city === "St Helena") {
    return "\\b(?:St\\.?|Saint)\\s+Helena\\b";
  }
  const parts = city.split(/\s+/).map(escapeRegExp);
  return `\\b${parts.join("\\s+")}\\b`;
}

function cityPattern(city) {
  return new RegExp(cityPatternSource(city), "i");
}

function findAllCityMatches(text) {
  const matches = [];
  for (const city of ALLOWED_CITIES_SORTED) {
    const pattern = new RegExp(cityPatternSource(city), "gi");
    let m;
    while ((m = pattern.exec(text)) !== null) {
      matches.push({ city, start: m.index, end: m.index + m[0].length });
    }
  }
  return matches;
}

function isStrictlyInside(inner, outer) {
  return (
    outer.start <= inner.start &&
    inner.end <= outer.end &&
    outer.end - outer.start > inner.end - inner.start
  );
}

function pruneContainedMatches(matches) {
  return matches.filter(
    (m, i) => !matches.some((other, j) => i !== j && isStrictlyInside(m, other))
  );
}

function pickRightmostCityMatch(matches) {
  if (!matches.length) return null;
  const best = matches.reduce((a, b) => (b.end > a.end ? b : a));
  return best.city;
}

function matchAllowlistedCityInSegment(segment) {
  if (!segment?.trim()) return null;
  const pruned = pruneContainedMatches(findAllCityMatches(segment));
  return pickRightmostCityMatch(pruned);
}

export function matchAllowlistedCityInText(text) {
  if (!text?.trim()) return null;
  const bullet = text.lastIndexOf("•");
  if (bullet >= 0) {
    const afterBullet = text.slice(bullet + 1);
    const fromBullet = matchAllowlistedCityInSegment(afterBullet);
    if (fromBullet) return fromBullet;
  }
  return matchAllowlistedCityInSegment(text);
}

export function sanitizePublicRoofType(roofType) {
  if (!roofType?.trim()) return DEFAULT_PUBLIC_ROOF_LABEL;
  const raw = roofType.trim();
  const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const spaced = raw.toLowerCase();
  if (ALLOWED_ROOF_TYPES.has(spaced)) return ALLOWED_ROOF_TYPES.get(spaced);
  if (ALLOWED_ROOF_TYPES.has(key)) return ALLOWED_ROOF_TYPES.get(key);
  return DEFAULT_PUBLIC_ROOF_LABEL;
}

function isDegenerateMarketingPair(roof, city) {
  if (roof.toLowerCase() === city.toLowerCase()) return true;
  const cityToken = city.toLowerCase();
  const roofTokens = roof.toLowerCase().split(/\s+/);
  if (roofTokens.includes(cityToken)) return true;
  return false;
}

export function isAllowlistedPublicTitle(name) {
  const t = name?.trim() ?? "";
  if (!t) return false;
  if (KNOWN_SAFE_TITLES.has(t)) return true;
  const parts = t.split(/,\s*/);
  if (parts.length !== 2) return false;
  const roof = parts[0].trim();
  const city = parts[1].trim();
  if (!ALLOWED_ROOF_LABELS.has(roof)) return false;
  if (city !== DEFAULT_PUBLIC_CITY_LABEL && !ALLOWED_CITIES.includes(city)) return false;
  if (isDegenerateMarketingPair(roof, city)) return false;
  return true;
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
  const right = matchAllowlistedCityInText(m[2].trim());
  if (!right) return false;
  const roofLike = left.split(/\s+/).every((w) => PERSON_NAME_SKIP.has(w));
  if (roofLike) return false;
  return containsLikelyPersonName(left) || looksLikeInitialsPersonName(left);
}

export function isValidMarketingProjectTitle(name) {
  return isAllowlistedPublicTitle(name);
}

export function isKnownSafeInstitutionalTitle(name) {
  return KNOWN_SAFE_TITLES.has(name?.trim() ?? "");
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

export function titleCaseCity(city) {
  return matchAllowlistedCityInText(city);
}

export function parseCityFromAddressString(address) {
  return matchAllowlistedCityInText(address);
}

export function extractAddressPartFromName(name) {
  if (!name) return null;
  const dash = name.indexOf(" - ");
  if (dash >= 0) return name.slice(dash + 3).trim();
  return name;
}

export function inferCityFromProject(project) {
  return matchAllowlistedCityInText(project.address);
}

export function formatMarketingNameFromProject(project) {
  const roof = sanitizePublicRoofType(project.roof_type);
  const city = inferCityFromProject(project) ?? DEFAULT_PUBLIC_CITY_LABEL;
  if (isDegenerateMarketingPair(roof, city)) {
    return `${roof}, ${DEFAULT_PUBLIC_CITY_LABEL}`;
  }
  return `${roof}, ${city}`;
}

export function resolvePublicProjectNameFromProject(project) {
  const raw = project.name?.trim() ?? "";
  if (KNOWN_SAFE_TITLES.has(raw)) return raw;

  const roof = sanitizePublicRoofType(project.roof_type);
  const cityFromAddress = matchAllowlistedCityInText(project.address);

  if (cityFromAddress) {
    if (isDegenerateMarketingPair(roof, cityFromAddress)) {
      return `${roof}, ${DEFAULT_PUBLIC_CITY_LABEL}`;
    }
    return `${roof}, ${cityFromAddress}`;
  }

  if (isAllowlistedPublicTitle(raw)) {
    return raw;
  }

  return formatMarketingNameFromProject(project);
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
  const {
    full_story: _fullStory,
    work_summary: _workSummary,
    seo_alt_text: _seoAlt,
    story_caption: _storyCaption,
    short_description: _shortDescription,
    description: _description,
    address: _address,
    ...rest
  } = project;
  return {
    ...rest,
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