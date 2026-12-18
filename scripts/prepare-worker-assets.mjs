import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "dist", "assets");
const vitePublicDir = path.join(root, "dist", "public");
const astroClientDir = path.join(root, "dist", "astro", "client");

await rm(assetsDir, { recursive: true, force: true });
await mkdir(assetsDir, { recursive: true });

await cp(vitePublicDir, assetsDir, { recursive: true });
await cp(astroClientDir, assetsDir, { recursive: true });

console.log("Prepared Cloudflare Workers static assets in dist/assets");
