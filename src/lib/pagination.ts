export const PAGE_SIZE = 6;

export interface PaginatedResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  prevUrl: string | undefined;
  nextUrl: string | undefined;
}

export function pageUrl(basePath: string, page: number): string {
  const normalized = basePath.endsWith("/") ? basePath : `${basePath}/`;
  return page <= 1 ? normalized : `${normalized}halaman/${page}/`;
}

export function sortByNewest<T extends { publishedAt: string }>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function paginateItems<T>(
  allItems: readonly T[],
  page: number,
  basePath: string,
  pageSize = PAGE_SIZE,
): PaginatedResult<T> {
  const totalItems = allItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  const items = allItems.slice(start, start + pageSize);

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    prevUrl: currentPage > 1 ? pageUrl(basePath, currentPage - 1) : undefined,
    nextUrl:
      currentPage < totalPages ? pageUrl(basePath, currentPage + 1) : undefined,
  };
}
