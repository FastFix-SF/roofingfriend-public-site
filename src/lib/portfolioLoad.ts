/** Clear the portfolio grid skeleton when this fetch generation is still current. */
export function shouldClearPortfolioLoading(
  requestGeneration: number,
  currentGeneration: number
): boolean {
  return requestGeneration === currentGeneration;
}

export function portfolioListsEqual<T extends { id: string; name: string; is_featured: boolean | null }>(
  a: T[],
  b: T[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].id !== b[i].id ||
      a[i].name !== b[i].name ||
      a[i].is_featured !== b[i].is_featured
    ) {
      return false;
    }
  }
  return true;
}