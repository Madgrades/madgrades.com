# End-to-end fixture

`course-db.sqlite.gz` is the course-db the hermetic e2e run serves
(`npm run e2e:hermetic`), from Madgrades/madgrades-course-db's `fixture`
command: course-data cut down to the courses in its `fixture/courses.txt`,
built as a release. `course-db.sqlite.gz.sha256` is its checksum, checked
before every run.

Built from course-db's `fixture-subset` branch (Madgrades/madgrades-course-db#25)
with course-data 6a96318, 80 courses. docs/TESTING.md ("The fixture") says
what it covers and how to refresh it.
