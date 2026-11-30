# Which test covers which row

One file per area, `<area>.md` (and `deferred.md` for the deferred rows), written by whoever writes the tests of that area (rules 6 and 7 of `tasks.md`). `check-scenarios.mjs` reads the row lines of every file here except this one.

A file looks like this:

    # remove-tags

    remove-tags 1.1 | clicking the X button of
    remove-tags 1.2 | #422 removes the last tag, and "remove" gives its value
    remove-tags 1.3 | NOT WRITTEN: differs from the row

    ## Found while writing tests

    - `remove-tags 1.3`: the row says the focus stays in the input; the test shows it on <body>

A row line is `<area> <batch>.<row> | <the title of the test, or a part of it that is written literally in the spec file>`, or `<area> <batch>.<row> | NOT WRITTEN: <the reason>`.
