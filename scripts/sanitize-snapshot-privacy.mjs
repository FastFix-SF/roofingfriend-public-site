#!/usr/bin/env node
/**
 * Strip PII, dead photo rows, and storage URLs from portfolio-snapshot.json.
 * Privacy rules live in src/lib/portfolioPrivacyCore.mjs (shared with the app).
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
  sanitizeSnapshotProject,
  stripPhotoStorageUrls,
  photoRowHasDisplayableUrl,
} from "../src/lib/portfolioPrivacyCore.mjs";

const path = "src/data/portfolio-snapshot.json";
const data = JSON.parse(readFileSync(path, "utf8"));

for (let i = 0; i < (data.projects ?? []).length; i++) {
  data.projects[i] = sanitizeSnapshotProject(data.projects[i]);
  delete data.projects[i].image_url;
  delete data.projects[i].thumbnail_url;
}

const nextPhotos = {};
for (const [projectId, rows] of Object.entries(data.photos ?? {})) {
  const kept = (rows ?? []).map(stripPhotoStorageUrls).filter(photoRowHasDisplayableUrl);
  if (kept.length) nextPhotos[projectId] = kept;
}
data.photos = nextPhotos;

writeFileSync(path, JSON.stringify(data, null, 2));
console.log(
  `Sanitized ${path}: ${data.projects.length} projects, ${Object.keys(data.photos).length} photo groups`
);