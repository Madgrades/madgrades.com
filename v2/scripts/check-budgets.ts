// Checks the production build against the size budgets in
// docs/PERFORMANCE.md: each island (with everything it loads up front, the
// Preact renderer included) is at most 30 KB gzipped, and all CSS together
// is at most 20 KB gzipped. Run after `npm run build`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const assets = "dist/client/_astro";
const islandBudget = 30 * 1024;
const cssBudget = 20 * 1024;
// Every folder in src/islands is one island, built as a chunk of the same name.
const islands = readdirSync("src/islands");

const files = readdirSync(assets);
const gzipped = (file: string) =>
  gzipSync(readFileSync(join(assets, file)), { level: 9 }).length;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

/** A chunk and the chunks it imports statically, which load with it. */
function closure(file: string, seen: Set<string>): void {
  if (seen.has(file)) {
    return;
  }
  seen.add(file);
  const code = readFileSync(join(assets, file), "utf8");
  for (const match of code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) {
    const imported = match[1];
    if (imported !== undefined) {
      closure(imported, seen);
    }
  }
}

const renderer = files.filter((f) => /^client\.[\w-]+\.js$/.test(f));
let failed = false;
for (const island of islands) {
  const entry = files.find(
    (f) => f.startsWith(`${island}.`) && f.endsWith(".js"),
  );
  if (entry === undefined) {
    console.error(`✘ ${island}: no chunk in ${assets}`);
    failed = true;
    continue;
  }
  const loaded = new Set<string>();
  for (const start of [entry, ...renderer]) {
    closure(start, loaded);
  }
  const size = [...loaded].reduce((sum, f) => sum + gzipped(f), 0);
  const ok = size <= islandBudget;
  failed ||= !ok;
  console.log(
    `${ok ? "✓" : "✘"} island ${island}: ${kb(size)} gzipped (budget ${kb(islandBudget)})`,
  );
}

const css = files.filter((f) => f.endsWith(".css"));
const cssSize = css.reduce((sum, f) => sum + gzipped(f), 0);
const cssOk = cssSize <= cssBudget;
failed ||= !cssOk;
console.log(
  `${cssOk ? "✓" : "✘"} CSS: ${kb(cssSize)} gzipped over ${String(css.length)} files (budget ${kb(cssBudget)})`,
);

const raster = files.filter((f) => /\.(png|jpe?g|gif|webp|avif)$/.test(f));
if (raster.length > 0) {
  console.log(`  note: raster images in the build: ${raster.join(", ")}`);
}

process.exitCode = failed ? 1 : 0;
