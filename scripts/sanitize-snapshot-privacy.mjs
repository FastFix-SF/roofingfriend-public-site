#!/usr/bin/env node
/**
 * Strip PII/street data and dead photo rows from portfolio-snapshot.json for the bundle.
 */
import { readFileSync, writeFileSync } from "node:fs";

const path = "src/data/portfolio-snapshot.json";

const STREET_SUFFIX =
  /\b\d{1,6}\s+(?:[NSEW]\s+)?[\w'.-]+(?:\s+[\w'.-]+){0,6}\s+(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\b/i;
const PERSON_DASH = /^[A-Za-z][A-Za-z\s.'-]{1,60}\s*-\s*.+\d/;
const ORDINAL_ST =
  /\b\d{1,6}(?:st|nd|rd|th)\s+(?:St|Street|Ave|Avenue|Dr|Drive|Rd|Road)\b/i;

function containsStreet(text) {
  if (!text?.trim()) return false;
  return (
    STREET_SUFFIX.test(text) ||
    ORDINAL_ST.test(text) ||
    /\b\d{1,6}\s+\w+\s+St\b/i.test(text)
  );
}

function looksLikeStreetTitle(name) {
  if (!name?.trim()) return true;
  const t = name.trim();
  if (/^\d+\s/.test(t)) return true;
  return containsStreet(t) || PERSON_DASH.test(t);
}

function parseCity(address) {
  if (!address?.trim()) return null;
  const s = address.trim();
  let m = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{1,40}?)\s*,\s*(?:CA|California)\b/i);
  if (m) return m[1].trim();
  m = s.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (m && !/^\d/.test(m[1])) return m[1].trim();
  m = s.match(/•\s*([^,•]+)/);
  if (m) {
    const part = m[1].trim();
    const cityOnly = part.match(/^([A-Za-z][A-Za-z\s.-]+?)(?:\s+California|\s+CA|\s+\d{5})?$/i);
    if (cityOnly) return cityOnly[1].trim();
  }
  m = s.match(/-\s*([A-Za-z][A-Za-z\s.-]{2,40})\s*$/);
  if (m) return m[1].trim();
  return null;
}

function inferCity(project) {
  const fromAddr = parseCity(project.address);
  if (fromAddr) return fromAddr;
  const dash = project.name?.indexOf(" - ");
  const fromName = dash >= 0 ? parseCity(project.name.slice(dash + 3)) : parseCity(project.name);
  if (fromName) return fromName;
  const trail = project.name?.match(/,\s*([A-Za-z][A-Za-z\s.-]{2,30})\s*$/);
  if (trail && !/^\d/.test(trail[1])) return trail[1].trim();
  return null;
}

function marketingName(project) {
  const roof = project.roof_type?.trim() || "Roofing";
  const city = inferCity(project) || "Bay Area";
  return `${roof}, ${city}`;
}

function resolveName(project) {
  const raw = project.name?.trim() ?? "";
  if (raw && !looksLikeStreetTitle(raw) && !containsStreet(raw)) return raw;
  return marketingName(project);
}

function isPublicUrl(url) {
  return (
    url &&
    (url.includes("/object/public/") || url.includes("/render/image/public/"))
  );
}

function hasDisplayablePhoto(row) {
  const full = row.photo_url && !isPublicUrl(row.photo_url) ? row.photo_url : "";
  const thumb =
    row.thumbnail_url && !isPublicUrl(row.thumbnail_url) ? row.thumbnail_url : null;
  return Boolean(full || thumb);
}

const data = JSON.parse(readFileSync(path, "utf8"));

for (const p of data.projects ?? []) {
  p.name = resolveName(p);
  p.address = null;
  if (containsStreet(p.description)) p.description = null;
  delete p.image_url;
  delete p.thumbnail_url;
}

const nextPhotos = {};
for (const [projectId, rows] of Object.entries(data.photos ?? {})) {
  const kept = (rows ?? [])
    .map((row) => {
      if (containsStreet(row.caption)) row.caption = null;
      row.photo_url = isPublicUrl(row.photo_url) ? "" : row.photo_url ?? "";
      if (row.thumbnail_url && isPublicUrl(row.thumbnail_url)) row.thumbnail_url = null;
      return row;
    })
    .filter(hasDisplayablePhoto);
  if (kept.length) nextPhotos[projectId] = kept;
}
data.photos = nextPhotos;

writeFileSync(path, JSON.stringify(data, null, 2));
console.log(
  `Sanitized ${path}: ${data.projects.length} projects, ${Object.keys(data.photos).length} photo groups`
);