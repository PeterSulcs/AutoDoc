import { readFile } from "node:fs/promises";
import { z } from "zod";
import type { AutodocConfig } from "./types.js";

const viewportSchema = z.object({
  name: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const configSchema = z.object({
  projectName: z.string().min(1),
  startUrls: z.array(z.string().url()).min(1),
  allowedHosts: z.array(z.string().min(1)).min(1),
  includePaths: z.array(z.string()).default(["/"]),
  excludePaths: z.array(z.string()).default([]),
  maxPages: z.number().int().positive().default(25),
  maxDepth: z.number().int().nonnegative().default(2),
  viewports: z.array(viewportSchema).min(1),
  authStatePath: z.string().nullable().default(null),
  waitUntil: z.enum(["load", "domcontentloaded", "networkidle"]).default("networkidle"),
});

export async function loadConfig(configPath: string): Promise<AutodocConfig> {
  const raw = await readFile(configPath, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  return configSchema.parse(parsed);
}
