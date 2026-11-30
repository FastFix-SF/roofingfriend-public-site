#!/usr/bin/env node
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  containsStreetAddress,
  resolvePublicProjectNameFromProject,
  shouldReplaceDisplayName,
} from "../src/lib/portfolioPrivacyCore.mjs";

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

const ALLOWLIST = ["123 Main St, City, CA"];

function stripAllowlisted(text) {
  let out = text;
  for (const phrase of ALLOWLIST) {
    out = out.split(phrase).join("");
  }
  return out;
}

const scrubbed = stripAllowlisted(blob);
const leaks = [];

const signWithToken = /\/object\/sign\/[^"'\s]*\?[^"'\s]*token=/i;
if (signWithToken.test(blob)) {
  leaks.push("dist-sign-token");
}

const streetHits =
  scrubbed.match(
    /\b\d{1,6}\s+[\w'.-]{2,50}\s+(?:St|Street|Dr|Drive|Ave|Avenue|Rd|Road|Way|Ct|Court|Blvd|Boulevard|Ln|Lane|Ter|Terrace|Pl|Place|Cir|Circle)\b/gi
  ) ?? [];
for (const hit of streetHits) {
  leaks.push(`dist-street:${hit}`);
}

if (/(?:\b\d{3}[-.\s)]?\d{3}[-.\s]?\d{4}\b|\(\d{3}\)\s*\d{3})/.test(scrubbed)) {
  leaks.push("dist-phone");
}
if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(scrubbed)) {
  leaks.push("dist-email");
}
if (/Budget\s*:\s*\$|(?:^|[^a-zA-Z$])\$\s*[\d,]+/.test(scrubbed)) {
  leaks.push("dist-money");
}

const blocklist = [
  "Gilmartin",
  "1711 Tenth",
  "Brian Dougherty",
  "Pendergast",
  "Fernanda Garcia",
  "Ext.7",
  "Kuiko texis",
];
for (const token of blocklist) {
  if (scrubbed.includes(token)) leaks.push(`dist-blocklist:${token}`);
}

const snapshotPath = "src/data/portfolio-snapshot.json";
if (existsSync(snapshotPath)) {
  const snapshotRaw = readFileSync(snapshotPath, "utf8");
  if (signWithToken.test(snapshotRaw)) {
    leaks.push("snapshot-sign-token");
  }
  const data = JSON.parse(snapshotRaw);
  for (const p of data.projects ?? []) {
    if (p.description) leaks.push(`snapshot-description:${p.id}`);
    if (p.address) leaks.push(`snapshot-address:${p.id}`);
    if (p.name !== resolvePublicProjectNameFromProject(p)) {
      leaks.push(`snapshot-name-unresolved:${p.name?.slice(0, 40)}`);
    }
    if (shouldReplaceDisplayName(p.name) || containsStreetAddress(p.name)) {
      leaks.push(`snapshot-bad-name:${p.name?.slice(0, 40)}`);
    }
  }
  for (const rows of Object.values(data.photos ?? {})) {
    for (const row of rows) {
      if (row.caption) leaks.push(`snapshot-caption:${row.id}`);
    }
  }
}

if (leaks.length) {
  console.error("Portfolio dist privacy check failed:", [...new Set(leaks)].slice(0, 25));
  process.exit(1);
}

console.log("Portfolio dist privacy check passed.");