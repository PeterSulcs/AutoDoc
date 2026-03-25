import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { Page } from "playwright";

export async function saveScreenshot(page: Page, targetPath: string, fullPage = true): Promise<string> {
  await mkdir(dirname(targetPath), { recursive: true });
  await page.screenshot({ path: targetPath, fullPage });
  return targetPath;
}
