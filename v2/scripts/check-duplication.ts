// Fails when src/ gains a copy-pasted block that main doesn't have
// (CLAUDE.md, UI rule 13). jscpd scans main's tree with the same settings
// (`--baseline-from-ref`), so there is no baseline file to keep up to date
// or to conflict on. Prints each new clone's two places, since jscpd's own
// output lists every clone, old and new alike.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

interface Place {
  readonly name: string;
  readonly start: number;
  readonly end: number;
}

interface Report {
  readonly duplicates: readonly {
    readonly isNew?: boolean;
    readonly lines: number;
    readonly firstFile: Place;
    readonly secondFile: Place;
  }[];
}

const baseRef = process.env.DUPLICATION_BASE_REF ?? "origin/main";
const out = mkdtempSync(join(tmpdir(), "jscpd-"));
try {
  const run = spawnSync(
    "jscpd",
    [
      "--config",
      ".jscpd.json",
      "--baseline-from-ref",
      baseRef,
      "--reporters",
      "json",
      "--output",
      out,
      "--silent",
    ],
    { encoding: "utf8", shell: false },
  );
  if (run.error !== undefined || run.status !== 0) {
    console.error(run.error?.message ?? run.stderr);
    process.exit(1);
  }
  const report = JSON.parse(
    readFileSync(join(out, "jscpd-report.json"), "utf8"),
  ) as Report;
  const place = (p: Place) =>
    `${relative(process.cwd(), resolve("src", p.name))}:${String(p.start)}-${String(p.end)}`;
  const fresh = report.duplicates.filter((clone) => clone.isNew === true);
  if (fresh.length === 0) {
    console.log(`No new copy-pasted code against ${baseRef}.`);
  } else {
    console.error(`New copy-pasted code against ${baseRef}:`);
    for (const clone of fresh) {
      console.error(
        `  ${String(clone.lines)} lines: ${place(clone.firstFile)} = ${place(clone.secondFile)}`,
      );
    }
    console.error(
      "Reuse the shared component or function instead of copying it (CLAUDE.md, UI rule 13).",
    );
    process.exit(1);
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
