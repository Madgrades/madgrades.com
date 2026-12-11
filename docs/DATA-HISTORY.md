# Data history

How Madgrades keeps a versioned, historical record of every source it
ingests: what we knew, from which edition, for which term, and what
changed. Written 2026-12-11; the steps are tracked in
[#644](https://github.com/Madgrades/madgrades.com/issues/644). It covers the whole pipeline:
`madgrades-pdf-archive` (raw files), `madgrades-course-data` (raw, clean
and tables), `madgrades-course-db` (the SQLite release), api-v2 and this
site.

The short version:

- Every source file is archived once, by content hash, with a manifest
  row saying where and when it came from. Nothing is overwritten; a
  reissued file is a new edition.
- Every fact in course-db carries two kinds of time: valid time (the term
  or year it describes) and record time (the source edition that told
  us).
- course-db keeps the full history, but the API and the site read a
  "current" view by default, chosen in one place at release time. Visitors
  mostly need the latest numbers; history is for us: provenance, diffs,
  re-parsing and audits.
- Each source declares one of two policies, **latest** or **series**, and
  the site shows history only where a feature opts in.
- Each release ships a diff against the previous one. A diff much larger
  than the new editions explain fails the release, which catches parser
  bugs.

## Audit: how it works today

State of `main` in each repo on 2026-12-11.

### Sources ingested today

Only the Registrar's PDFs: the grade distribution reports (`PDGR`, Fall
1996 on) and the Departmental Instructional Reports (`DIR`, Fall 2006 on).
course-db also reads two hand-placed catalog snapshots in its `catalog/`
folder (AEFIS, April 2018, and the Guide's course index, December 2026),
used only for full titles and subject names. Requisites, descriptions,
programs and majors, College Scorecard, IPEDS and the university's yearly
files are not ingested yet. The design below is meant to be in place
before they are, so each lands versioned from its first edition.

### Per layer

| Layer | Immutable | Overwritten | History kept |
| --- | --- | --- | --- |
| `madgrades-pdf-archive` | Nothing by rule. Vetting (`scripts/vet_pdf_pr.py`) only auto-merges pull requests that add new files | A file per term at `grades/<term>-grades.pdf` and `dir/<term>-dir.pdf`; a replacement goes to the same path (done once: a wrong 378 KB upload of `1262-grades.pdf` was replaced by the real 6.9 MB report the same day, commit `ed52c57`, 2026-02-15). The Docker image is tagged only `:latest` | Only in git history. No manifest: no URL, fetch time, hash or edition per file |
| `madgrades-course-data` | Nothing | `sync-pdf-archive.yml` runs `rm -rf raw clean tables` and regenerates every term on each archive change; a Dependabot bump of the extractor does the same. File names carry only the term. `instructors.csv` and `subjects.csv` hold current names by design | Only in git (squash merges) and Kaggle's version list. `pdf-archive.rev` pins one archive commit for the whole repo. No gate stops a change to an old term if the quality gates pass |
| `madgrades-course-db` | Every release: tags `db-<date>-<sha7>` are never deleted or clobbered (17 so far); the append-only `legacy_ids/` and `codes/` ledgers | The "Latest" flag. Entity rows (titles, names, listings, totals) are recomputed in each new file. `catalog/guide_courses.csv` has no date in its name, so the next Guide snapshot would replace it | Yes, as whole files on GitHub Releases. No manifest or checksum in the release, no `build_info` table; the inputs are recoverable only through the tag's commit and its submodule pin |
| api-v2 | Opens each release read-only and `immutable` | Polls `releases/latest` hourly and keeps only the current release and the one before it on disk | No, by design; GitHub Releases is the history. `GetVersion` returns the release tag |
| madgrades.com | | | Shows one release; the response cache is keyed by its tag |

### Things that overwrite or lose history today

1. **A reissued Registrar PDF replaces the old one** at the same path.
   The old bytes survive only as a git blob; nothing records that an
   edition changed, when, or why.
2. **Reissues of past terms are never noticed.** `report-watch` only
   downloads grade reports for terms newer than the newest archived, and
   DIRs that are missing. A Registrar reissue of an older term is not
   checked for.
3. **course-data rewrites every term on each run.** An extractor change or
   an archive change silently rewrites old terms' CSVs under the same
   names; only git history shows it, and no gate asks whether an old
   term was meant to change.
4. **Citations link to `main`, not to what the release used.** api-v2
   (`services/course_page.rs`) and the site (`domain/course/term-source.ts`,
   `api/server/pdf-proxy.ts`) build PDF and CSV links on the `main`
   branch. After a reissue or a re-extraction, a page from an older
   release cites a PDF page or CSV line that may no longer hold the number
   shown.
5. **Catalog snapshots in course-db are unversioned files.** A new Guide
   snapshot would replace `catalog/guide_courses.csv`, and full titles
   would change with no record of which edition gave them.
6. **No release records its inputs.** A release's notes are counts; the
   archive commit, course-data commit and extractor digest are not inside
   the database or the notes.

What already works and is kept: whole-release immutability on GitHub,
stable course IDs with an append-only legacy ledger (`legacy_ids/`, and a
build failure if an ID or code from the last release would stop working),
row-level lineage for grades (`pdf_page`, `raw_csv_line`,
`clean_csv_line`, exposed as `term_sources`), and the GPA citations in
[GPA-PROVENANCE.md](GPA-PROVENANCE.md).

### Sizes

| Thing | Size |
| --- | --- |
| pdf-archive repo | about 210 MB (60 grade reports, 57 DIRs) |
| course-data working tree | about 570 MB (`raw/` 167 MB, `clean/` 230 MB, `tables/` 174 MB) |
| course-db release | 168 MB gzipped, about 480 MB uncompressed |
| api-v2's cap on an uncompressed release | 512 MB (`data/update.rs`) |

The last two rows are the binding constraint: the database has about
30 MB of headroom under the API's cap, so history cannot simply be added
to the served file.

## Research

The design follows established practice, scaled down to files and one
SQLite database.

- **Bitemporal data.** Martin Fowler, [Bitemporal
  History](https://martinfowler.com/articles/bitemporal-history.html):
  "actual history records what history should be given perfect
  transmission of information… record history captures how our knowledge
  of history changes." [XTDB key
  concepts](https://docs.xtdb.com/concepts/key-concepts.html): valid time
  is "a user-managed dimension", system time is "the audit history of all
  changes to records". Snodgrass, *Developing Time-Oriented Database
  Applications in SQL* (1999, [free
  PDF](https://www2.cs.arizona.edu/~rts/tdbbook.pdf)) is the reference
  for doing both in plain SQL without native temporal support, which is
  SQLite's case. SQL:2011 standardized application-time and
  system-versioned tables, keeping the history apart from current rows
  (Kulkarni and Michels, [Temporal features in
  SQL:2011](https://sigmodrecord.org/2012/09/30/temporal-features-in-sql2011/),
  SIGMOD Record 2012).
- **Slowly changing dimensions, type 2.** [Kimball
  Group](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-2/):
  a type 2 change "add[s] a new row in the dimension with the updated
  attribute values", with an effective and expiration marker and a current
  flag. [dbt snapshots](https://docs.getdbt.com/docs/build/snapshots) are
  the modern form (`dbt_valid_from`, `dbt_valid_to` NULL for the current
  row). A snapshot only sees changes between its runs, which is why we
  keep every fetched file rather than only the rows we derived.
- **Append-only raw zone.** The [medallion
  architecture](https://www.databricks.com/glossary/medallion-architecture)'s
  bronze layer keeps source data as-is with load metadata, as an archive
  that lets you reprocess "without rereading the data from the source
  system". [Pro Git, Git
  Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects): git
  is "a content-addressable filesystem", so a file stored by its hash is
  stored once. Simon Willison's [git
  scraping](https://simonwillison.net/2020/Oct/9/git-scraping/) is the
  lightweight precedent for keeping fetched files in git.
- **SQLite.** SQLite has no system versioning, so history is explicit
  columns plus separate history tables, as
  [sqlite-history](https://github.com/simonw/sqlite-history) does with
  `_<table>_history` tables. [Generated
  columns](https://www.sqlite.org/gencol.html) and partial indexes keep
  "current" lookups cheap. [VACUUM
  INTO](https://www.sqlite.org/lang_vacuum.html) writes a minimal copy for
  a release. [sqldiff](https://www.sqlite.org/sqldiff.html) diffs two
  databases but pairs rows by rowid unless given `--primarykey`, so our
  facts need natural keys. [Dolt](https://github.com/dolthub/dolt) ("Git
  for Data") was considered and rejected: a versioned SQL server is more
  than a single shipped file needs.
- **Diffs as regression tests.**
  [dbt-audit-helper](https://github.com/dbt-labs/dbt-audit-helper)'s
  `compare_all_columns` reports matching, missing and conflicting rows per
  column against a unique key, and can fail a build. Datafold's
  [data-diff](https://github.com/datafold/data-diff) did the same across
  databases but is archived (May 2024), so we write our own small diff.
- **Our sources do revise the past.** IPEDS releases provisional data and
  later revised/final data, and institutions may "revise their data if
  they believe they were inaccurately reported in the prior year using the
  IPEDS Prior Year Revision (PYR) system" ([timing of IPEDS data
  collection](https://nces.ed.gov/ipeds/use-the-data/timing-of-ipeds-data-collection)).
  The College Scorecard [change
  log](https://collegescorecard.ed.gov/data/changelog/) records replaced
  values ("recalculated all repayment rates and replaced the previously
  published repayment rate data values", 2017), and its [institution data
  documentation](https://collegescorecard.ed.gov/assets/InstitutionDataDocumentation.pdf)
  says each cohort default rate release carries "updates/revisions to the
  immediately prior two cohorts". The Registrar's reports can change too:
  its DIR folder keeps only the latest year, so a file not archived while
  posted is gone.

## Design

### 1. One raw archive pattern for every source

Generalize `madgrades-pdf-archive` into the archive for every source. It
keeps its name (links and the downstream jobs already point at it).

**Layout.**

```
sources/<source>/<sha256>.<ext>        the file, named by its content hash
manifest/<source>.tsv                  one row per edition, append-only
grades/<term>-grades.pdf               legacy paths, kept during migration
dir/<term>-dir.pdf
```

`<source>` is a short stable id from the source registry below
(`registrar-grades`, `registrar-dir`, `guide-catalog`, `scorecard`,
`ipeds`, `uw-yearly-<name>`).

**Manifest row** (`manifest/<source>.tsv`, tab-separated, one header):

| Column | Meaning |
| --- | --- |
| `seq` | Archive-wide ordinal, assigned on append, never reused. The record-time clock: a larger `seq` was learned later |
| `edition_id` | `<source>:<key>:<n>`, for example `registrar-grades:1262:2` |
| `key` | What the file covers, in the source's own terms: a term code, an academic year (`2024-25`), a release label (`scorecard-2026-11`) |
| `n` | Edition number for that key, from 1 |
| `url` | Where it was fetched |
| `fetched_at` | UTC timestamp of the fetch |
| `published_on` | The source's own date, when it states one, else empty |
| `sha256`, `bytes`, `media_type` | Of the stored file |
| `text_sha256` | Hash of the extracted text, to tell a real reissue from a byte-only change (Box and PDF tools rewrite metadata) |
| `supersedes` | The `edition_id` it replaces for the same key, else empty |
| `kind` | `first` for an edition 1, `reissue` when the source published a new version, `correction` when our earlier file was never a real edition (a wrong upload). The build skips an edition a `correction` supersedes |
| `note` | Why a person added or reviewed it, else empty |

**Rules, enforced by the vetting script:**

- Files under `sources/` may only be added, and a file's name must equal
  its hash.
- Manifest files may only gain rows at the end; no row changes.
- A new edition of an existing key (`n` > 1) never auto-merges. It opens
  a pull request labelled `reissue` for a person to confirm, with the
  text diff summary attached.
- Files over GitHub's 100 MB limit (the full Scorecard download, for
  example) are stored as a release asset of the archive repo named by
  their hash, and the manifest row says so. The archive keeps the whole
  file, not a UW-only slice: re-parsing must not depend on our earlier
  filtering.

**Watching for reissues.** `report-watch` gains a monthly pass that
re-downloads every listed file whose key is already archived, compares
`sha256` and then `text_sha256`, and opens a reissue pull request when the
text changed. Each new source gets a watcher of the same shape: fetch,
hash, append if new.

Git stores identical content once, so copying today's legacy files into
`sources/` costs no space. The backfill reads git history: every distinct
blob ever at a legacy path becomes an edition, with `fetched_at` from its
commit. `1262-grades.pdf` becomes editions 1 and 2, the second a
`correction` with the note "wrong file uploaded".

### 2. Source registry and policies

One file, `sources.textproto` in the archive (the format course-db's
`config/` already uses), lists each source: id, publisher, landing URL,
licence or terms note, valid-time grain (term, academic year, cohort) and
policy.

| Policy | Meaning | Sources |
| --- | --- | --- |
| **series** | The history along valid time is the product: one value per term or year, each shown. Editions only correct a point; the site shows each point's latest edition | Registrar grades by term, DIR sections by term, enrollment ranks by year, graduates by year |
| **latest** | The site shows only the newest edition's facts. Older editions are kept for provenance, diffs and audits | Catalog requisites and descriptions, programs, federal pay and debt (Scorecard), time to degree, the university's yearly files |

A source changes policy only by a decision entry. Either way, course-db
keeps every edition.

### 3. Two kinds of time on every fact

- **Valid time**: the term (`term_code`) or academic year the fact
  describes. Part of the fact's key.
- **Record time**: the source edition that told us, as the manifest's
  `seq`. Each fact version has `recorded_seq` (the first edition that
  stated this value) and `superseded_seq` (the first later edition of the
  same source and key that stated something else or dropped it; NULL while
  current). This is type 2 with editions as the clock.

Using the manifest's `seq` instead of timestamps keeps builds
deterministic: the same archive commit gives the same history, and a
release's knowledge is "every edition with `seq` up to N".

A third axis, our own parser, is not stored per row: a release is a whole
file, every release is kept, and the release diff (section 5) shows what
a parser change moved.

**Stable entity ids.** Facts point at ids that survive renumbering and
renaming, never at display strings:

| Entity | Id | Survives |
| --- | --- | --- |
| Course | course-db's `course_id`, with `legacy_ids` and `codes` ledgers | renumbering, cross-listing, splits (today) |
| Instructor | employee ID | renames (today) |
| Subject | Registrar subject code (numeric) | abbreviation and name changes (today) |
| Program (major, certificate) | new `program_id`: a name-based UUID of the Guide's program code at first sight, with the same append-only legacy ledger as courses | renames and code changes |
| Federal unit | IPEDS `unitid` plus CIP code and credential level, mapped to `program_id` in a hand-kept ledger | CIP revisions (2010 to 2020) |

The ledgers generalize into one `entity_alias(kind, alias, id, since_seq)`
table; `legacy_ids` becomes its course rows.

### 4. Schema in course-db

All new tables are additive. `seq` columns reference
`source_edition(seq)`.

```sql
-- Provenance, in the served file
CREATE TABLE source (
  source_id   TEXT PRIMARY KEY,                 -- 'registrar-grades'
  publisher   TEXT NOT NULL,
  policy      TEXT NOT NULL CHECK (policy IN ('series', 'latest')),
  landing_url TEXT NOT NULL
) STRICT;

CREATE TABLE source_edition (
  seq          INTEGER PRIMARY KEY,             -- the manifest's seq
  edition_id   TEXT NOT NULL UNIQUE,            -- 'registrar-grades:1262:2'
  source_id    TEXT NOT NULL REFERENCES source,
  key          TEXT NOT NULL,                   -- '1262', '2024-25'
  n            INTEGER NOT NULL CHECK (n >= 1),
  url          TEXT NOT NULL,
  fetched_at   TEXT NOT NULL,
  published_on TEXT,
  sha256       TEXT NOT NULL,
  supersedes   INTEGER REFERENCES source_edition(seq),
  UNIQUE (source_id, key, n)
) STRICT;

CREATE TABLE source_file (
  source_file_id INTEGER PRIMARY KEY,
  seq            INTEGER NOT NULL REFERENCES source_edition,
  path           TEXT NOT NULL,                 -- 'sources/registrar-grades/<sha256>.pdf'
  archive_commit TEXT NOT NULL                  -- pins the citation link
) STRICT;

CREATE TABLE release_info (                     -- one row
  release_tag        TEXT NOT NULL,
  built_at           TEXT NOT NULL,
  max_seq            INTEGER NOT NULL,          -- what this release knew
  archive_commit     TEXT NOT NULL,
  course_data_commit TEXT NOT NULL,
  extractor_digest   TEXT NOT NULL,
  schema_version     INTEGER NOT NULL
) STRICT;
```

**Current tables and history tables.** Each versioned fact has a current
table, which the API reads, and a `_history` table with the superseded
versions, in the SQL:2011 split. Current rows carry `recorded_seq` and
`source_file_id`; history rows add `superseded_seq NOT NULL CHECK
(superseded_seq > recorded_seq)`. A view `<fact>_all` is the `UNION ALL`
of both for as-of queries.

| Fact | Current table (served) | Valid time | Key |
| --- | --- | --- | --- |
| Grades | `grades` (exists) gains `recorded_seq`, `source_file_id` | `term_code` | term, subject, number, section, occurrence |
| Sections, meetings, teachings | existing tables gain the same two columns | `term` | as today |
| Requisites | `current_course_requisite(course_id, catalog_year, text, tree, recorded_seq, source_file_id)` | `catalog_year` | `course_id` |
| Descriptions | `current_course_description(course_id, catalog_year, text, recorded_seq, source_file_id)` | `catalog_year` | `course_id` |
| Programs | `current_program(program_id, kind, name, school, catalog_year, recorded_seq, source_file_id)` | `catalog_year` | `program_id` |
| Enrollment ranks | `program_enrollment(program_id, academic_year, students, rank, recorded_seq, source_file_id)` | `academic_year` | program, year |
| Graduates | `program_graduates(program_id, academic_year, level, count, recorded_seq, source_file_id)` | `academic_year` | program, year, level |
| Federal metrics | `current_federal_metric(program_id, metric, cohort, value, suppressed, recorded_seq, source_file_id)` | `cohort` (for example `2019-20 completers`) | program, metric, cohort |
| Time to degree | `current_time_to_degree(program_id, entry_cohort, metric, value, recorded_seq, source_file_id)` | `entry_cohort` | program, cohort, metric |

The example from the brief, in full:

```sql
CREATE TABLE course_requisite_history (
  course_id      TEXT NOT NULL REFERENCES courses,
  catalog_year   TEXT NOT NULL,                  -- valid time: '2024-25'
  text           TEXT NOT NULL,                  -- as printed
  tree           TEXT NOT NULL CHECK (json_valid(tree)),  -- parsed AND/OR tree
  recorded_seq   INTEGER NOT NULL REFERENCES source_edition(seq),
  superseded_seq INTEGER NOT NULL REFERENCES source_edition(seq),
  source_file_id INTEGER NOT NULL REFERENCES source_file,
  CHECK (superseded_seq > recorded_seq),
  PRIMARY KEY (course_id, catalog_year, recorded_seq)
) STRICT;
```

**Series versus latest in the current tables.** For a series source the
current table holds every valid-time point at its latest edition (all
terms' grades). For a latest source it holds only the newest valid-time
point (this year's requisites); older catalog years go to `_history` with
the editions. The policy is applied once, in the build, so the API never
filters by edition.

**Where history lives.** The served file holds the current tables plus
`source`, `source_edition`, `source_file`, `release_info` and
`change_note` (section 6): a few MB. The `_history` tables go in a second
release asset, `course-history.sqlite.gz`, built by the same run from the
same schema. Reasons: the served file is about 30 MB under api-v2's
512 MB cap, and visitors' paths never read history. An opt-in feature that
needs history reads it through `ATTACH` on a read-only connection, or its
build step copies the few rows it needs into the served file.

**How the build makes history.** The build is still a pure function of
its inputs. It reads the manifest, extracts every edition (course-data
keeps superseded editions' outputs beside the current ones), and for each
source and key walks editions in `seq` order, comparing each edition's
facts by natural key: a new or changed value opens a version, a changed
or missing one closes the previous version with that `seq`. It does not
depend on the previous release's file, so a parser fix rewrites history
consistently.

### 5. "As of" queries and the release diff

**As of an edition or release.** With `:seq` from `release_info.max_seq`
of the release you care about, or any manifest `seq`:

```sql
SELECT course_id, catalog_year, text
FROM course_requisite_all
WHERE recorded_seq <= :seq
  AND (superseded_seq IS NULL OR superseded_seq > :seq);
```

"What did we say about Fall 2019 before the reissue" is the same query on
`grades_all` with `term_code = 1202`. These are for us, the verifier and
researchers; they run on the history file, never in a visitor's request.

**Release diff.** The build compares the new database with the previous
release (which `build-database.sh` already downloads as `--published`). A
`diff` subcommand of the course-db tool lists, per fact table, rows added,
changed (by natural key, column by column) and removed, grouped by source
and valid-time point. It writes:

- `diff.json`, a release asset, with every changed key;
- a summary at the top of the release notes: "registrar-grades 1262:
  edition 2, 412 rows changed; everything else unchanged".

**Diff as a regression gate.** Each changed valid-time point must be
explained by a new edition in this release's manifest range, or by an
input change the pull request declares (an extractor or config bump). CI
fails when:

- any point changes with no new edition and no declared input change;
- a declared parser change moves more than 0.5% of a table's rows, or any
  headline aggregate (a course's GPA) by more than 0.01, unless the pull
  request carries the `expected-diff` label and the diff summary in its
  body.

A parser bug then shows up as a large, unexplained diff in review instead
of on the site. `madgrades-verifier`'s canaries keep checking served pages
against the release.

### 6. API and site: what visitors see

The core flow does not change. Pages read current tables through the page
methods; history is never on a hot path.

**Citations name their edition.** Extending
[GPA-PROVENANCE.md](GPA-PROVENANCE.md):

- `TermSource` gains a `SourceEdition` (edition id, publisher, published
  date or fetch date, edition number, and whether it superseded another).
  Additive proto fields; the resource API gets the same message where it
  returns sources.
- PDF and CSV links are built from `source_file.archive_commit` and the
  content path, and from `release_info.course_data_commit`, not from
  `main`. A cited page then always opens the exact file and line the
  release used, whatever happens upstream later. The site's PDF proxy
  takes the same pinned path.
- Sources rows read, for example, "Registrar grade report, Fall 2025
  (reissued 2026-02-15)". A number shown from a latest-policy source
  names its edition the same way: "College Scorecard, November 2026
  release".

**What changed notes, opt-in.** The build writes candidate notes into a
small served table:

```sql
CREATE TABLE change_note (
  entity_kind TEXT NOT NULL CHECK (entity_kind IN ('term', 'course', 'program')),
  entity_id   TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('reissued', 'requisites_changed', 'revised')),
  valid_label TEXT NOT NULL,          -- 'Fall 2019', '2024-25'
  seq         INTEGER NOT NULL REFERENCES source_edition(seq)
) STRICT;
```

Each feature decides whether to show them, and each starts off. The first
two candidates:

- A reissued term's citation row says so (inside Sources, so it is
  provenance, not page clutter). On by default once built, since it
  explains why a number may differ from an old screenshot.
- A future requisites section may show "Prerequisites changed in 2024-25"
  as one quiet line. Off until that feature's own decision.

**As-of views.** None on the site for now. The candidates where history
is the point are already series (GPA by term, enrollment and graduates by
year) and are shown along valid time. An as-of view of a latest source
("what were the prerequisites when I enrolled in 2022") would be its own
Feature issue with a decision. Researchers get history from the history
asset and Kaggle, not the site.

### 7. Size and cost

- **Archive.** Grade and DIR PDFs grow by about 3 files a year; reissues
  are rare. The Guide is a few MB per edition; Scorecard and IPEDS full
  files go to release assets. All free on public GitHub; no new service.
- **Served database.** New provenance tables and `change_note`: under
  5 MB. New sources' current tables for UW only (a few hundred programs,
  about 10,000 courses' requisites and descriptions): about 10 to 20 MB.
  That is most of today's 30 MB of headroom, so the build gets a size
  budget check (fail above 500 MB uncompressed) and raising api-v2's cap
  is a separate, deliberate change if needed.
- **History file.** Only superseded versions. Type 2 rows exist only for
  changes, so a catalog edition adds its diffs, not its size. Expected
  well under 50 MB gzipped for years.
- **Releases.** Every release stays (about 170 MB each today). That is
  GitHub's storage, at no charge for a public repo; the diff makes it
  cheap to see which ones matter.
- **Stack.** Nothing new to run: files in git and GitHub Releases, the
  manifest as TSV, SQLite with plain tables and views, the course-db build
  and api-v2 (Rust, sqlx) as today. No temporal database, no Dolt, no
  object store.

### 8. Migration, in small steps

Expand and contract: each step adds alongside what exists, readers move,
and only then does anything old stop. No step rewrites or deletes
production data or a published release.

1. **Manifest backfill (archive).** Add `manifest/`, `sources/` and
   `sources.textproto` for the two Registrar sources, filled from git
   history (`1262` gets two editions, the second a correction). Legacy
   paths stay exactly as they are.
2. **Archive rules (archive).** Vetting enforces add-only `sources/`,
   append-only manifests and human review for reissues. `report-watch`
   writes the manifest row with each new file and gains the monthly
   reissue pass. A reissue still also updates the legacy path, so nothing
   downstream breaks yet.
3. **Edition-aware extraction (course-data).** Read the manifest instead
   of the legacy paths; record each output's edition in a
   `tables/source_files.csv`; extract superseded editions to
   `editions/` folders beside the current outputs; add a gate that an old
   term's files change only with a new edition or a declared input
   change.
4. **Provenance tables and release info (course-db).** Add `source`,
   `source_edition`, `source_file`, `release_info` and the
   `recorded_seq`, `source_file_id` columns. Bump `mv_schema`. Nothing
   reads them yet.
5. **Release diff and gate (course-db).** The `diff` subcommand,
   `diff.json`, the release-notes summary, the CI gate and the size budget.
6. **History asset (course-db).** Build `_history` tables and `_all`
   views into `course-history.sqlite.gz`. Move `catalog/` snapshots into
   the archive as `guide-catalog` and `aefis-catalog` editions.
7. **Pinned citations (api-v2).** Build source links from
   `source_file.archive_commit` and `release_info`, add `SourceEdition` to
   `TermSource` (additive). Old fields keep working.
8. **Edition in Sources (site).** Show the edition in citation rows and
   the reissue note; update GPA-PROVENANCE.md's inventory.
9. **New sources land in the pattern.** Catalog requisites,
   descriptions and programs; Scorecard; IPEDS; the university's yearly
   files. Each starts with its registry entry and policy, its watcher and
   manifest, then its tables. Each is its own issue.
10. **Contract.** When nothing reads the legacy paths (checked by
    searching all repos and the live API's links), freeze them: vetting
    rejects any change to `grades/` and `dir/`, and new editions go only to
    `sources/`. The legacy files stay forever for old links.
