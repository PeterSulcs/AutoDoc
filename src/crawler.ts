import type { Page } from "playwright";
import type { AutodocConfig } from "./types.js";

export type CrawlTarget = {
  url: string;
  depth: number;
};

function matchesScopedPath(pathname: string, includePaths: string[], excludePaths: string[]): boolean {
  const included = includePaths.some((path) => pathname.startsWith(path));
  const excluded = excludePaths.some((path) => pathname.startsWith(path));
  return included && !excluded;
}

export function shouldVisitUrl(candidate: string, config: AutodocConfig): boolean {
  try {
    const url = new URL(candidate);
    return config.allowedHosts.includes(url.host) && matchesScopedPath(url.pathname, config.includePaths, config.excludePaths);
  } catch {
    return false;
  }
}

export async function discoverLinks(page: Page, config: AutodocConfig): Promise<string[]> {
  const links = await page.locator("a[href]").evaluateAll((elements) =>
    elements.map((element) => (element as HTMLAnchorElement).href).filter(Boolean),
  );

  return Array.from(new Set(links)).filter((link) => shouldVisitUrl(link, config));
}
