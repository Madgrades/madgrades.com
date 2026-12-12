# End-to-end fixture

`course-db.sqlite.gz` is the course-db the hermetic e2e run serves
(`npm run e2e:hermetic`), from Madgrades/madgrades-course-db's `fixture`
command: course-data cut down to the courses in its `fixture/courses.txt`,
built as a release. `course-db.sqlite.gz.sha256` is its checksum, checked
before every run.

From course-db release db-2026-12-12-3b490c2 (its `course-db-fixture.sqlite.gz`),
which has the catalog's facts, DAPIR's enrollment ranks, the Guide's
course designations, each section's DIR page and CSV lines for its
courses, and where the archive keeps each cited file
(`source_file.asset_url`). docs/TESTING.md ("The fixture") says
what it covers and how to refresh it.
