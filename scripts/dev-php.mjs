import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolvePhpBin } from "./resolve-php-bin.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const phpRoot = path.join(rootDir, "client", "src", "ui");
const host = process.env.PHP_DEV_HOST ?? "127.0.0.1";
const port = process.env.PHP_DEV_PORT ?? "8070";
const phpBin = resolvePhpBin();

console.log(`[php] Serving ${phpRoot}`);
console.log(`[php] http://${host}:${port}/ (Vite proxies /xampp-php → here)`);
console.log("[php] MySQL still uses XAMPP — start Apache/MySQL in XAMPP Control Panel if the database is offline.");

const child = spawn(
  phpBin,
  ["-S", `${host}:${port}`, "-t", phpRoot],
  { stdio: "inherit", cwd: rootDir, shell: process.platform === "win32" }
);

child.on("error", (err) => {
  console.error("[php] Failed to start PHP built-in server:", err.message);
  console.error("[php] Set PHP_BIN to your php.exe (e.g. C:\\xampp\\php\\php.exe) or add PHP to PATH.");
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});

process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
