// Fails when src/ gains a copy-pasted block that main doesn't have
// (CLAUDE.md, UI rule 13). jscpd scans this tree and main's (extracted
// with `git archive`) with the same settings, and new-clones.ts compares
// them per file pair, so a clone main already has may move or change a
// little without failing. There is no baseline file to keep up to date or
// to conflict on.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { type Clone, newClones } from "./new-clones.ts";

interface Place {
  readonly name: string;
  readonly start: number;
  readonly end: number;
}

interface Report {
  readonly duplicates: readonly {
    readonly lines: number;
    readonly fragment: string;
    readonly firstFile: Place;
    readonly secondFile: Place;
  }[];
}

const baseRef = process.env.DUPLICATION_BASE_REF ?? "origin/main";
const work = mkdtempSync(join(tmpdir(), "jscpd-"));

/**
 * jscpd's clones in the v2 folder `root`, with paths relative to its src/.
 * jscpd reads the config's paths against the config file's folder, so each
 * tree needs its own copy.
 */
function clonesIn(root: string, out: string): Clone[] {
  const config = join(root, ".jscpd.json");
  const run = spawnSync(
    "jscpd",
    ["--config", config, "--reporters", "json", "--output", out, "--silent"],
    { cwd: root, encoding: "utf8", shell: false },
  );
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(run.error?.message ?? run.stderr);
  }
  const report = JSON.parse(
    readFileSync(join(out, "jscpd-report.json"), "utf8"),
  ) as Report;
  const path = (place: Place) =>
    relative(join(root, "src"), resolve(root, "src", place.name));
  return report.duplicates.map((clone) => ({
    files: [path(clone.firstFile), path(clone.secondFile)],
    lines: clone.lines,
    firstStart: clone.firstFile.start,
    secondStart: clone.secondFile.start,
    fragment: clone.fragment,
  }));
}

try {
  const base = join(work, "base");
  execFileSync("mkdir", ["-p", base]);
  // From the repository root: git reads the path against the working
  // directory's place in the tree-ish otherwise.
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
  const archive = execFileSync("git", ["archive", `${baseRef}:v2`, "src"], {
    cwd: root,
    maxBuffer: 1 << 30,
  });
  execFileSync("tar", ["-x", "-C", base], { input: archive });
  copyFileSync(".jscpd.json", join(base, ".jscpd.json"));
  const fresh = newClones(
    clonesIn(process.cwd(), join(work, "current-report")),
    clonesIn(base, join(work, "base-report")),
  );
  if (fresh.length === 0) {
    console.log(`No new copy-pasted code against ${baseRef}.`);
  } else {
    console.error(`New copy-pasted code against ${baseRef}:`);
    for (const clone of fresh) {
      console.error(
        `  ${String(clone.lines)} lines: src/${clone.files[0]}:${String(clone.firstStart)} = src/${clone.files[1]}:${String(clone.secondStart)}`,
      );
    }
    console.error(
      "Reuse the shared component or function instead of copying it (CLAUDE.md, UI rule 13).",
    );
    process.exitCode = 1;
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
