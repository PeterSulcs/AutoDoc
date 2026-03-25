import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { CrawlArtifact, PageArtifact } from "./types.js";

function renderPage(page: PageArtifact): string {
  const nav = page.navigation.map((item) => `- [${item.text || item.href}](${item.href})`).join("\n") || "- None";
  const actions = page.actions.map((item) => `- ${item.role}: ${item.name}`).join("\n") || "- None";
  const forms = page.forms.map((form) => {
    const fields = form.fields.map((field) => `  - ${field.label} (${field.type})${field.required ? " required" : ""}`).join("\n") || "  - None";
    return `- ${form.name}\n${fields}`;
  }).join("\n") || "- None";
  const screenshots = page.screenshots.map((shot) => `- ${shot}`).join("\n") || "- None";
  const interactions = page.interactions.map((state) => `- ${state.label}${state.screenshotPath ? ` — ${state.screenshotPath}` : ""}`).join("\n") || "- None";

  return `# ${page.title || page.url}

URL: ${page.url}
Depth: ${page.depth}

## Headings
${page.headings.map((heading) => `- ${heading}`).join("\n") || "- None"}

## Navigation
${nav}

## Actions
${actions}

## Forms
${forms}

## Screenshots
${screenshots}

## Interaction states
${interactions}

## Notes
${page.notes.map((note) => `- ${note}`).join("\n") || "- None"}
`;
}

export async function writeMarkdownDocs(outputDir: string, artifact: CrawlArtifact): Promise<void> {
  const docsDir = join(outputDir, "docs");
  await mkdir(docsDir, { recursive: true });

  const index = [
    `# ${artifact.projectName}`,
    "",
    `Generated: ${artifact.generatedAt}`,
    "",
    "## Pages",
    ...artifact.pages.map((page, index) => `- [${page.title || page.url}](./page-${index + 1}.md)`),
    "",
  ].join("\n");

  await writeFile(join(docsDir, "index.md"), index, "utf8");

  await Promise.all(
    artifact.pages.map((page, index) => writeFile(join(docsDir, `page-${index + 1}.md`), renderPage(page), "utf8")),
  );
}
