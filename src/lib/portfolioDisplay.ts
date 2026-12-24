import type { PortfolioProject } from "@/lib/portfolioTypes";
import { sanitizePublicRoofType } from "@/lib/portfolioPrivacyCore.mjs";

export function publicRoofTypeLabel(project: PortfolioProject): string {
  return sanitizePublicRoofType(project.roof_type);
}

export function publicCategoryLabel(project: PortfolioProject): string | null {
  const raw = project.project_category || project.project_type;
  if (!raw?.trim()) return null;
  const t = raw.trim();
  if (/^(residential|commercial|other)$/i.test(t)) {
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  }
  return t === "Residential" || t === "Commercial" ? t : null;
}