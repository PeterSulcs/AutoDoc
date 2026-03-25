import type { Page } from "playwright";
import type { InteractionSnapshot } from "./types.js";

export async function exploreSafeInteractions(page: Page): Promise<InteractionSnapshot[]> {
  const snapshots: InteractionSnapshot[] = [];
  const tabButtons = page.locator('[role="tab"]');
  const tabCount = await tabButtons.count();

  for (let index = 0; index < Math.min(tabCount, 4); index += 1) {
    const tab = tabButtons.nth(index);
    const label = (await tab.textContent())?.trim() || `Tab ${index + 1}`;
    try {
      await tab.click({ timeout: 1500 });
      await page.waitForTimeout(300);
      snapshots.push({
        label: `Tab: ${label}`,
        notes: [`Activated tab ${label}`],
      });
    } catch {
      snapshots.push({
        label: `Tab: ${label}`,
        notes: [`Could not safely activate tab ${label}`],
      });
    }
  }

  return snapshots;
}
