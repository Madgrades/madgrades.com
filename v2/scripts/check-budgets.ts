// Checks the production build against the size budgets in
// docs/PERFORMANCE.md: each island (with everything it loads up front, the
// Preact renderer included) is at most 30 KB gzipped in at most 3 files
// fetched in at most 2 rounds, and the CSS each page carries (inlined in its
// HTML, plus any stylesheet files) is at most 20 KB gzipped. Run after
// `npm run build`. With BUDGET_SITE_URL set to a running production build
// (`npm run preview` with the API), it also checks each page type's HTML and
// the CSS that HTML carries.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { cssBudget, htmlBudgets, servedCssBytes } from "./html-budgets.ts";

const assets = "dist/client/_astro";
const islandBudget = 30 * 1024;
// The island's file and the renderer, then the shared runtime they import
// (integrations/island-runtime-chunk.ts). On a phone's slow network each
// round of imports costs a round trip, so more files or rounds than this
// mean Rolldown split the runtime again.
const islandFilesBudget = 3;
const islandRoundsBudget = 2;
// Every folder in src/islands is one island, built as a chunk of the same
// name, except the components islands share, which go into the island
// runtime chunk (integrations/island-runtime-chunk.ts).
const sharedIslandComponents = new Set([
  "close-button",
  "course-suggestions",
  "icon",
]);
const islands = readdirSync("src/islands").filter(
  (folder) => !sharedIslandComponents.has(folder),
);

const files = readdirSync(assets);
const gzipped = (file: string) =>
  gzipSync(readFileSync(join(assets, file)), { level: 9 }).length;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

// A size past this share of its budget passes with a warning, so a pull
// request sees the limit coming before the one that trips it.
const warnShare = 0.9;

/**
 * The mark for a size check: pass, pass near the limit, or fail. On GitHub
 * Actions a near or failed check is also an annotation on the run's summary.
 */
function sizeMark(name: string, size: number, budget: number): string {
  const share = `${String(Math.round((size / budget) * 100))}% of ${kb(budget)}`;
  if (size > budget) {
    annotate("error", `${name} is over its budget: ${kb(size)}, ${share}`);
    return "✘";
  }
  if (size > budget * warnShare) {
    annotate("warning", `${name} is near its budget: ${kb(size)}, ${share}`);
    return "⚠";
  }
  return "✓";
}

function annotate(level: "error" | "warning", message: string): void {
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log(`::${level} title=Size budget::${message}`);
  }
}

/** The chunks a chunk imports statically, which load with it. */
function staticImports(file: string): string[] {
  const code = readFileSync(join(assets, file), "utf8");
  return [...code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].flatMap(
    (match) => (match[1] === undefined ? [] : [match[1]]),
  );
}

/**
 * A chunk and the chunks it imports statically, each with the round of
 * requests it is fetched in: the browser learns of an import only once the
 * file importing it has arrived.
 */
function closure(
  file: string,
  round: number,
  rounds: Map<string, number>,
): void {
  const known = rounds.get(file);
  if (known !== undefined && known <= round) {
    return;
  }
  rounds.set(file, round);
  for (const imported of staticImports(file)) {
    closure(imported, round + 1, rounds);
  }
}

const renderer = files.filter((f) => /^client\.[\w-]+\.js$/.test(f));
// Every page's layout script loads with the HTML; what it imports is in the
// browser before an island hydrates, so the island waits on one round only.
const layoutScript = files.find((f) => f.startsWith("page-layout.astro_"));
const withPage = new Set(
  layoutScript === undefined ? [] : staticImports(layoutScript),
);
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
  const loaded = new Map<string, number>();
  for (const start of [entry, ...renderer]) {
    closure(start, 1, loaded);
  }
  const size = [...loaded.keys()].reduce((sum, f) => sum + gzipped(f), 0);
  const rounds = Math.max(...loaded.values());
  const ok =
    size <= islandBudget &&
    loaded.size <= islandFilesBudget &&
    rounds <= islandRoundsBudget;
  failed ||= !ok;
  const mark = ok ? sizeMark(`island ${island}`, size, islandBudget) : "✘";
  console.log(
    `${mark} island ${island}: ${kb(size)} gzipped in ${String(loaded.size)} files over ${String(rounds)} rounds (budget ${kb(islandBudget)}, ${String(islandFilesBudget)} files, ${String(islandRoundsBudget)} rounds)`,
  );
  for (const [file, round] of [...loaded].sort((a, b) => a[1] - b[1])) {
    const early = round > 1 && withPage.has(file);
    console.log(
      `    round ${String(round)}: ${file} ${kb(gzipped(file))}${early ? " (already loaded with the page)" : ""}`,
    );
    if (round > 1 && !early) {
      console.log(`    ✘ ${file} is not loaded with the page`);
      failed = true;
    }
  }
}

/**
 * Each page route's CSS (inline blocks and external `/_astro/*.css` files),
 * read from the server build's manifest. Rollup may put the manifest in the
 * entry or in a shared chunk, so both are read.
 */
interface RouteCss {
  readonly inline: string;
  readonly files: readonly string[];
}

function cssByRoute(): Map<string, RouteCss> {
  const chunks = "dist/server/chunks";
  const entry = [
    "dist/server/entry.mjs",
    ...readdirSync(chunks)
      .filter((f) => f.endsWith(".mjs"))
      .map((f) => join(chunks, f)),
  ]
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  const byRoute = new Map<string, RouteCss>();
  const stylesKey = '"styles":';
  for (let at = entry.indexOf(stylesKey); at !== -1;) {
    const start = at + stylesKey.length;
    const end = jsonEnd(entry, start);
    const styles = JSON.parse(entry.slice(start, end)) as {
      type: string;
      content?: string;
      src?: string;
    }[];
    const route = /^,"routeData":\{[^}]*?"route":"([^"]+)"/.exec(
      entry.slice(end, end + 200),
    )?.[1];
    const inline = styles.map((s) => s.content ?? "").join("");
    const routeFiles = styles.flatMap((s) =>
      s.type === "external" && s.src !== undefined
        ? [s.src.replace(/^\/?_astro\//, "")]
        : [],
    );
    if (route !== undefined && (inline !== "" || routeFiles.length > 0)) {
      byRoute.set(route, { inline, files: routeFiles });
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

const routeCss = cssByRoute();
if (routeCss.size === 0) {
  console.error("✘ CSS: no styles found in the server build");
  failed = true;
}
for (const [route, css] of routeCss) {
  const inlineSize =
    css.inline === "" ? 0 : gzipSync(css.inline, { level: 9 }).length;
  const externalSize = css.files.reduce((sum, f) => sum + gzipped(f), 0);
  const size = inlineSize + externalSize;
  const ok = size <= cssBudget;
  failed ||= !ok;
  console.log(
    `${sizeMark(`CSS ${route}`, size, cssBudget)} CSS ${route}: ${kb(size)} gzipped across ${String(css.files.length)} files${inlineSize > 0 ? " + inline" : ""} (budget ${kb(cssBudget)})`,
  );
}

const raster = files.filter((f) => /\.(png|jpe?g|gif|webp|avif)$/.test(f));
if (raster.length > 0) {
  console.log(`  note: raster images in the build: ${raster.join(", ")}`);
}

/** Where a page's bytes go, raw, for the line under each HTML check. */
function htmlParts(html: string): string {
  const parts: Record<string, RegExp> = {
    CSS: /<style[^>]*>[\s\S]*?<\/style>/g,
    scripts: /<script[^>]*>[\s\S]*?<\/script>/g,
    "island props": /\s(?:props|opts)="[^"]*"/g,
    SVG: /<svg[\s\S]*?<\/svg>/g,
  };
  return Object.entries(parts)
    .map(([name, pattern]) => {
      const bytes = (html.match(pattern) ?? []).join("").length;
      return `${name} ${kb(bytes)}`;
    })
    .join(", ");
}

const site = process.env.BUDGET_SITE_URL;
if (site === undefined) {
  console.log(
    "- HTML: not checked; set BUDGET_SITE_URL to a running production build",
  );
} else {
  for (const page of htmlBudgets) {
    const response = await fetch(new URL(page.path, site), {
      headers:
        page.labs === undefined ? {} : { cookie: `mg_labs=${page.labs}` },
    });
    const html = await response.text();
    const size = gzipSync(html, { level: 9 }).length;
    const ok = response.ok && size <= page.budgetKb * 1024;
    failed ||= !ok;
    const mark = response.ok
      ? sizeMark(`HTML ${page.name}`, size, page.budgetKb * 1024)
      : "✘";
    console.log(
      `${mark} HTML ${page.name}: ${kb(size)} gzipped, ${kb(html.length)} raw (budget ${kb(page.budgetKb * 1024)})${response.ok ? "" : `, status ${String(response.status)}`}`,
    );
    console.log(`    raw: ${htmlParts(html)}`);
    const css = await servedCssBytes(html, async (href) =>
      (await fetch(new URL(href, site))).text(),
    );
    failed ||= css > cssBudget;
    console.log(
      `${sizeMark(`CSS on ${page.name}`, css, cssBudget)} CSS on ${page.name}: ${kb(css)} gzipped (budget ${kb(cssBudget)})`,
    );
  }
}

process.exitCode = failed ? 1 : 0;
