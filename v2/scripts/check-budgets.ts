// Checks the production build against the size budgets in
// docs/PERFORMANCE.md: each island (with everything it loads up front, the
// Preact renderer included) is at most 30 KB gzipped, and the CSS each page
// carries (inlined in its HTML, plus any stylesheet files) is at most 20 KB
// gzipped. Run after `npm run build`.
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

/**
 * Each page route's inline CSS, read from the server build's manifest, where
 * `build.inlineStylesheets: "always"` puts it. Rollup may put the manifest
 * in the entry or in a shared chunk, so both are read.
 */
function inlineCssByRoute(): Map<string, string> {
  const chunks = "dist/server/chunks";
  const entry = [
    "dist/server/entry.mjs",
    ...readdirSync(chunks)
      .filter((f) => f.endsWith(".mjs"))
      .map((f) => join(chunks, f)),
  ]
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  const byRoute = new Map<string, string>();
  const stylesKey = '"styles":';
  for (let at = entry.indexOf(stylesKey); at !== -1;) {
    const start = at + stylesKey.length;
    const end = jsonEnd(entry, start);
    const styles = JSON.parse(entry.slice(start, end)) as {
      type: string;
      content?: string;
    }[];
    const route = /^,"routeData":\{[^}]*?"route":"([^"]+)"/.exec(
      entry.slice(end, end + 200),
    )?.[1];
    const inline = styles.map((s) => s.content ?? "").join("");
    if (route !== undefined && inline !== "") {
      byRoute.set(route, inline);
    }
    at = entry.indexOf(stylesKey, end);
  }
  return byRoute;
}

/** The index just past the JSON array or object that starts at `start`. */
function jsonEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") {
        i++;
      } else if (c === '"') {
        inString = false;
      }
    } else if (c === '"') {
      inString = true;
    } else if (c === "[" || c === "{") {
      depth++;
    } else if (c === "]" || c === "}") {
      depth--;
      if (depth === 0) {
        return i + 1;
      }
    }
  }
  throw new Error(`unterminated JSON at ${String(start)}`);
}

// Stylesheet files left in the build (the development-only clean look)
// count against every page, as if each page loaded them.
const cssFiles = files.filter((f) => f.endsWith(".css"));
const cssFileSize = cssFiles.reduce((sum, f) => sum + gzipped(f), 0);
const inlineCss = inlineCssByRoute();
if (inlineCss.size === 0) {
  console.error("✘ CSS: no inline styles found in the server build");
  failed = true;
}
for (const [route, css] of inlineCss) {
  const size = gzipSync(css, { level: 9 }).length + cssFileSize;
  const ok = size <= cssBudget;
  failed ||= !ok;
  console.log(
    `${ok ? "✓" : "✘"} CSS ${route}: ${kb(size)} gzipped, inline plus ${String(cssFiles.length)} files (budget ${kb(cssBudget)})`,
  );
}

const raster = files.filter((f) => /\.(png|jpe?g|gif|webp|avif)$/.test(f));
if (raster.length > 0) {
  console.log(`  note: raster images in the build: ${raster.join(", ")}`);
}

process.exitCode = failed ? 1 : 0;
