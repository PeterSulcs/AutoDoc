import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { discoverLinks, shouldVisitUrl } from "./crawler.js";
import { extractActions, extractForms, extractHeadings, extractNavigation } from "./page-analyzer.js";
import { exploreSafeInteractions } from "./interaction-runner.js";
import { saveScreenshot } from "./screenshotter.js";
import { writeMarkdownDocs } from "./markdown-writer.js";
import type { AutodocConfig, CrawlArtifact, PageArtifact } from "./types.js";
import type { CrawlTarget } from "./crawler.js";

export async function runPipeline(config: AutodocConfig, outputDir: string): Promise<CrawlArtifact> {
  await mkdir(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    storageState: config.authStatePath ?? undefined,
  });

  const queue: CrawlTarget[] = config.startUrls.map((url) => ({ url, depth: 0 }));
  const seen = new Set<string>();
  const pages: PageArtifact[] = [];

  while (queue.length > 0 && pages.length < config.maxPages) {
    const current = queue.shift();
    if (!current || seen.has(current.url) || !shouldVisitUrl(current.url, config)) {
      continue;
    }

    seen.add(current.url);
    const page = await context.newPage();
    await page.goto(current.url, { waitUntil: config.waitUntil });

    const safeName = `page-${pages.length + 1}`;
    const screenshotPath = join(outputDir, "screenshots", `${safeName}.png`);
    await saveScreenshot(page, screenshotPath, true);

    const headings = await extractHeadings(page);
    const navigation = await extractNavigation(page);
    const actions = await extractActions(page);
    const forms = await extractForms(page);
    const interactions = await exploreSafeInteractions(page);
    const discoveredLinks = current.depth < config.maxDepth ? await discoverLinks(page, config) : [];

    for (const link of discoveredLinks) {
      if (!seen.has(link)) {
        queue.push({ url: link, depth: current.depth + 1 });
      }
    }

    pages.push({
      url: page.url(),
      title: await page.title(),
      depth: current.depth,
      headings,
      navigation,
      actions,
      forms,
      notes: [
        `Captured with waitUntil=${config.waitUntil}`,
        `Discovered ${discoveredLinks.length} in-scope links`,
      ],
      screenshots: [screenshotPath],
      interactions,
    });

    await page.close();
  }

  await browser.close();

  const artifact: CrawlArtifact = {
    projectName: config.projectName,
    generatedAt: new Date().toISOString(),
    pages,
  };

  await writeFile(join(outputDir, "artifact.json"), JSON.stringify(artifact, null, 2), "utf8");
  await writeMarkdownDocs(outputDir, artifact);
  return artifact;
}
