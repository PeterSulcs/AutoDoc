import { resolve } from "node:path";
import { loadConfig } from "./config.js";
import { runPipeline } from "./pipeline.js";

async function main(): Promise<void> {
  const configPath = process.argv[2];
  if (!configPath) {
    console.error("Usage: node dist/cli.js <config-path>");
    process.exit(1);
  }

  const config = await loadConfig(resolve(configPath));
  const artifact = await runPipeline(config, resolve("output"));
  console.log(`Generated documentation for ${artifact.pages.length} page(s).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
