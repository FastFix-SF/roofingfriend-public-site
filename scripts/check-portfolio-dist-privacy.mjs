#!/usr/bin/env node
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const distAssets = "dist/assets";
if (!existsSync(distAssets)) {
  console.error("dist/assets missing — run npm run build first");
  process.exit(1);
}

const portfolioChunks = readdirSync(distAssets).filter(
  (f) => f.startsWith("Portfolio-") && f.endsWith(".js")
);
if (!portfolioChunks.length) {
  console.error("No Portfolio-*.js chunk in dist/assets");
  process.exit(1);
}

const blob = portfolioChunks
  .map((f) => readFileSync(join(distAssets, f), "utf8"))
  .join("\n");

const streetHits =
  blob.match(
    /\b\d{1,6}\s+[\w'.-]{2,40}\s+(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane)\b/gi
  ) ?? [];

const blocklist = ["Gilmartin", "1711 Tenth", "Brian Dougherty", "Pendergast"];

const leaks = [
  ...streetHits.filter((h, i, arr) => arr.indexOf(h) === i),
  ...blocklist.filter((t) => blob.includes(t)),
];

if (leaks.length) {
  console.error("Portfolio dist contains possible street/PII tokens:", leaks.slice(0, 20));
  process.exit(1);
}

console.log("Portfolio dist privacy check passed.");