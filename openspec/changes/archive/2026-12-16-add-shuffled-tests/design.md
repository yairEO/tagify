# Design

## Decisions

1. **A workflow of its own**, not an option of `tests.yml`: it has another trigger, no retries, and no part in the report or the checks of a pull request.
2. **One browser per job.** A shuffled run of three browsers started a new browser for most tests, and took 34 minutes.
3. **The seed is the run number** unless one is given: another order every week, and the same one when a run is started again.
4. **4 workers, also in the command that repeats an order**: the number of workers decides which tests share a page.
5. **The image of `tests.yml`.** Its tag now stands in two files. The check of `tests.yml` and the skill `tagify-ci-and-prs` name both.

## Not verified

- The workflow itself. GitHub runs a schedule, and offers the button, only for a file on the default branch, `master`. After the merge of `next` into `master`, start it once by hand.
- GitHub turns a schedule off after 60 days without activity in the repository.

## Open Questions

None.
