import { existsSync } from "node:fs";

/** @returns {string | null} */
export function resolvePhpBin() {
  const candidates = [
    process.env.PHP_BIN,
    process.env.XAMPP_PHP_BIN,
    "C:\\xampp\\php\\php.exe",
    "C:\\Program Files\\xampp\\php\\php.exe",
    "php",
  ].filter(Boolean);

  for (const bin of candidates) {
    if (bin === "php") return bin;
    if (existsSync(bin)) return bin;
  }
  return "php";
}
