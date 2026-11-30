# Which test covers which row

One line per row of `scenarios.md` that has a test, added by whoever writes the tests (rule 7 of `tasks.md`). `check-scenarios.mjs` reads the lines below; it ignores everything that does not have their form.

    <area> <batch>.<row> | <the title of the test, or a part of it that is written literally in the spec file>
    <area> <batch>.<row> | NOT WRITTEN: <the reason>

