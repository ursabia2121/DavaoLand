import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "client", "dist");
const indexHtml = path.join(distDir, "index.html");

if (!fs.existsSync(indexHtml)) {
  console.error("\n[build] ERROR: client/dist/index.html was not created.");
  console.error("[build] Run: npm run build\n");
  process.exit(1);
}

const assetDirs = ["assets", "brand", "images"].filter((name) =>
  fs.existsSync(path.join(distDir, name))
);

console.log("\n[build] Production build ready:");
console.log(`  Folder: ${distDir}`);
console.log(`  Assets: ${assetDirs.join(", ") || "(none)"}`);
console.log("\n[build] XAMPP deployment:");
console.log("  1. Keep PHP API at: http://localhost/restate/client/src/ui/");
console.log("  2. Open the React app at: http://localhost/restate/client/dist/");
console.log("  3. Ensure Apache mod_rewrite is enabled (.htaccess in dist/ handles SPA routes)\n");
