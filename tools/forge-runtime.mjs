import { createHash } from "node:crypto";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
// Local reproducibility guard for trial receipts, not a digital signature.
// Bind to the shipped engine, its local assets and the physics test harness.
// Do not hash Git's author metadata, timestamps, cache or editor-only inventory.
export function runtimeId() {
  const sha = createHash("sha256");
  const files = [
    "index.html",
    "vite.config.ts",
    "package-lock.json",
    "tools/forge-runtime.mjs",
    "tests/network-controls.mjs",
    "tests/forge-trial.mjs",
    "tests/browser.mjs",
  ];
  for (const dir of ["src", "public"])
    for (const rel of readdirSync(dir, { recursive: true })) {
      const name = join(dir, rel).replaceAll("\\", "/");
      if (name.startsWith("src/resources/") && !name.startsWith("src/resources/e10b-")) continue;
      const stat = lstatSync(name);
      if (stat.isSymbolicLink()) throw Error("Symlink in game source: " + name);
      if (stat.isFile()) files.push(name);
    }
  for (const p of files.sort()) {
    const b = readFileSync(p);
    sha.update(p + "\0" + b.length + "\0").update(b);
  }
  return sha.digest("hex");
}
