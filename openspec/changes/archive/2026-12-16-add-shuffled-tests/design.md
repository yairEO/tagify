# Design

## Decisions

1. **A workflow of its own**, not an option of `tests.yml`: it has another trigger, no retries, and no part in the report or the checks of a pull request.
2. **One browser per job.** A shuffled run of three browsers started a new browser for most tests, and took 34 minutes.
3. **The seed is the run number** unless one is given: another order every week, and the same one when a run is started again.
4. **4 workers, also in the command that repeats an order**: the number of workers belongs to the order. It does not fix which tests share a page, since Playwright gives the next test to whichever worker is free. The summary page says so.
5. **The image of `tests.yml`.** Its tag now stands in two files. Both workflows check it, and the error and the skill `tagify-ci-and-prs` name both files.
6. **The error and a snapshot of the page of every failed test are kept**, since a failure may not come back when the order is repeated. Not a trace: with `--trace=retain-on-failure`, seed 1 and 4 workers, WebKit had run 325 of 1,145 tests after 10 minutes, with 16 failures, most of them crashes and timeouts. Without it, the same order took 3 minutes.

## Not verified

- The workflow itself. GitHub runs a schedule, and offers the button, only for a file on the default branch, `master`. After the merge of `next` into `master`, start it once by hand.
- GitHub turns a schedule off after 60 days without activity in the repository.

## Open Questions

None.
