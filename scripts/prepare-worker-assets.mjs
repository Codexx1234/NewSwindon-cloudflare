import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "dist", "assets");
const vitePublicDir = path.join(root, "dist", "public");
const astroClientDir = path.join(root, "dist", "astro", "client");
const astroWorkerConfig = path.join(root, "dist", "astro", "server", "wrangler.json");
const rootWorkerConfig = path.join(root, "wrangler.jsonc");

await rm(assetsDir, { recursive: true, force: true });
await mkdir(assetsDir, { recursive: true });

await cp(vitePublicDir, assetsDir, { recursive: true });
await cp(astroClientDir, assetsDir, { recursive: true });

// Astro generates its own Wrangler file for the server adapter. Keep the
// bindings from the project's root config, especially IDs for existing KV,
// Hyperdrive, and R2 resources, so deploy does not try to provision them again.
try {
  const rootConfig = JSON.parse(await readFile(rootWorkerConfig, "utf8"));
  const generatedConfig = JSON.parse(await readFile(astroWorkerConfig, "utf8"));

  for (const key of [
    "compatibility_date",
    "compatibility_flags",
    "vars",
    "hyperdrive",
    "r2_buckets",
    "kv_namespaces",
    "observability",
  ]) {
    if (rootConfig[key] !== undefined) {
      generatedConfig[key] = rootConfig[key];
    }
  }

  await writeFile(
    astroWorkerConfig,
    `${JSON.stringify(generatedConfig, null, 2)}\n`,
    "utf8"
  );
  console.log("Synchronized generated Astro Wrangler bindings");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  throw new Error(`Could not synchronize generated Wrangler config: ${message}`, { cause: error });
}

console.log("Prepared Cloudflare Workers static assets in dist/assets");
