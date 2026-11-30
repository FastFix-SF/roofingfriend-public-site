#!/usr/bin/env node
/**
 * One-off maintenance: remove storage URLs from portfolio-snapshot.json so the
 * committed file cannot reintroduce public bucket links into the bundle.
 */
import { readFileSync, writeFileSync } from "node:fs";

const path = "src/data/portfolio-snapshot.json";
const data = JSON.parse(readFileSync(path, "utf8"));

for (const p of data.projects ?? []) {
  p.address = null;
  delete p.image_url;
  delete p.thumbnail_url;
}

for (const rows of Object.values(data.photos ?? {})) {
  for (const row of rows) {
    row.photo_url = "";
    row.thumbnail_url = null;
  }
}

writeFileSync(path, JSON.stringify(data, null, 2));
console.log("Stripped storage URLs from", path);