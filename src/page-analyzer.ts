import type { Page } from "playwright";
import type { ActionElement, FormSummary, NavigationLink } from "./types.js";

export async function extractHeadings(page: Page): Promise<string[]> {
  return page.locator("h1, h2, h3").evaluateAll((elements) =>
    elements.map((element) => element.textContent?.trim() || "").filter(Boolean),
  );
}

export async function extractNavigation(page: Page): Promise<NavigationLink[]> {
  return page.locator("a[href]").evaluateAll((elements) =>
    elements.slice(0, 40).map((element) => ({
      text: element.textContent?.trim() || "",
      href: (element as HTMLAnchorElement).href,
    })),
  );
}

export async function extractActions(page: Page): Promise<ActionElement[]> {
  return page.locator('button, [role="button"], input[type="submit"]').evaluateAll((elements) =>
    elements.slice(0, 40).map((element) => ({
      role: element.getAttribute("role") || element.tagName.toLowerCase(),
      name: (element.textContent || element.getAttribute("value") || "").trim(),
    })).filter((item) => item.name),
  );
}

export async function extractForms(page: Page): Promise<FormSummary[]> {
  return page.locator("form").evaluateAll((forms) =>
    forms.map((form, index) => {
      const fields = Array.from(form.querySelectorAll("input, select, textarea")).map((field) => {
        const label = field.getAttribute("aria-label")
          || field.getAttribute("name")
          || field.getAttribute("id")
          || field.getAttribute("placeholder")
          || field.tagName.toLowerCase();
        return {
          label,
          type: field.getAttribute("type") || field.tagName.toLowerCase(),
          required: field.hasAttribute("required"),
        };
      });

      return {
        name: form.getAttribute("aria-label") || form.getAttribute("name") || `Form ${index + 1}`,
        fields,
      };
    }),
  );
}
