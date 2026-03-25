# autodoc

A Playwright-based architecture and starter implementation for automatically documenting websites and web apps.

## Goal

Given a starting URL and a safe crawl configuration, autodoc should:

- discover pages
- capture screenshots
- inspect headings, links, forms, and actions
- explore safe UI states like tabs and menus
- produce structured JSON artifacts
- generate Markdown documentation from those artifacts

## Architecture

Core modules:

- `src/config.ts` — typed config loading and validation
- `src/types.ts` — shared data structures for crawl output
- `src/crawler.ts` — route discovery and scoped navigation
- `src/page-analyzer.ts` — semantic extraction of UI structure
- `src/interaction-runner.ts` — safe exploration of tabs, dialogs, menus, accordions
- `src/screenshotter.ts` — screenshot capture helpers
- `src/markdown-writer.ts` — Markdown synthesis from artifacts
- `src/pipeline.ts` — orchestration layer
- `src/cli.ts` — command-line entrypoint

## Suggested workflow

1. Create a config file describing the target site and safety rules.
2. Log in manually if needed and save Playwright auth state.
3. Run autodoc against the configured site.
4. Review the generated JSON and Markdown output.
5. Optionally feed the artifacts into an LLM pass for more polished prose.

## Design principles

- Prefer structured extraction before prose generation.
- Never click destructive actions.
- Constrain crawling by host, path, and depth.
- Keep screenshots and JSON artifacts so docs can be regenerated without re-crawling.
- Treat mobile and desktop as separate documentation surfaces when useful.

## Example

```bash
npm install
npx playwright install
npm run build
node dist/cli.js ./examples/basic.config.json
```

Generated artifacts are written under `./output`.
