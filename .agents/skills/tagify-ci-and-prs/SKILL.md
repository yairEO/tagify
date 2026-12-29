---
name: tagify-ci-and-prs
description: Tagify's CI and pull-request conventions. Use before committing, before opening a pull request, and when reading the result of a CI run, a green one included.
---

The jobs, steps and permissions are in `.github/workflows/tests.yml`; the retries and reporters per project are in `playwright.config.js`. This skill holds what those files do not say: the maintainer's conventions, as the history of `next` shows them, and how to read a run.

A **mark** is a `test.fail(...)` call that records a known defect. A **flaky** result is a test that failed its first attempt and passed on a retry: CI retries twice (the `fuzz` project never), so a green check can hide one.

## Who does what

The agent's work ends at an open pull request into `next` with its CI result reported. The maintainer reviews and merges it, by rebase: the commits land on `next` with new hashes, so `git branch --merged` never lists the branch; `gh pr view <n> --json state` says whether it landed. Hard guardrail: the agent never merges a pull request and never pushes to `next` or `master`.

## Opening a pull request

1. **Branch.** One branch and one pull request per unit of work, made from `origin/next` and named `<type>/<short-name>` (`fix/data-loss-and-replace-tag`, `test/list-edge-fraction`, `docs/readme-corrections-2`). Done when `git log --oneline origin/next..HEAD` lists only your commits.
2. **Commit.**
   - Subject `type(scope): Sentence with a capital letter`, no full stop. Types in use: `test`, `fix`, `docs` (scopes `readme`, `openspec`, `homepage`), `chore`.
   - One logical change per commit; a fix and the removal of its mark go in the same commit.
   - The body says what was wrong and what happens now, in prose wrapped near 72 columns.
   - Stage by path. A file that was untracked before your work (`.github/copilot-instructions.md`, for one) is the maintainer's local file.

   Done when `git status --short` lists only untracked files that were there before your work.
3. **Leave `dist/` alone.** `dist/`, `index.html` and `docs/examples/dist/` are tracked and change only in release commits (the `version` script rebuilds them). `pnpm run test:dist` rewrites them; `git restore dist index.html docs/examples/dist` undoes that. Done when `git diff --stat origin/next -- dist index.html docs/examples/dist` prints nothing.
4. **Check locally**, with the runs `tagify-testing` names for your kind of change. Done when you hold the counts (passed, skipped) each command printed.
5. **Open it as a draft** with `gh pr create --draft --base next`: the repository's default branch is `master`, so `--base` is required. A change with a plan is archived before this push, unless a question or `(maintainer)` task is still open (`tagify-openspec`, "Archiving"). Right before you push, `git fetch origin` and `git rebase origin/next`: `next` moves often, and a pull request that conflicts with it gets no run. A rebase that brought new code into `src/` repeats the runs of step 4. Title: the commit subject when there is one commit, else `type: Summary` in the same style. Body, short and factual:
   - `## What this changes` (or `## What this fixes`): the change, with a table when there are several items; for a change in `src/`, the line "`dist/` is not rebuilt here".
   - `## Lines per case`, for a fix in `src/`: the added lines of the basic fix, then of each extra case, and the cases left out (`tagify-review`, "Worth its lines").
   - `## Why`, when the reason is not obvious from the first section.
   - `## Tests`, when the pull request adds, removes or renames tests: how many were added and removed, then each by its full title, a removed one struck through (`~~title~~`). A renamed test is one removed and one added. `pnpm run list:tests` prints this section, counted against `origin/next`.
   - `## Checked before opening`: one bullet per command with its real numbers, e.g. `three browsers against the sources: 2,933 passed, 64 skipped`.

   Done when `gh pr view <n> --json baseRefName` says `next`.
6. **Read its run** (next section). Done when you hold the passed and flaky counts of every test job.
7. **Mark it ready** with `gh pr ready <n>` once the run is green, or `paths-ignore` leaves the change without one. A change in `src/` also needs a review (`tagify-review`) that covers its last commit there, and a change with a plan needs it archived (`tagify-openspec`). Ask the maintainer every open question, `(maintainer)` tasks included, while it is a draft. Ready tells the maintainer that the work is finished: four pull requests called ready before their reviews were done had 13 more faults (#1631, #1632, #1637, #1643). Then report the URL with the counts, and name each review that ran. Done when `gh api repos/yairEO/tagify/pulls/<n> --jq .draft` says `false` and the report is sent.

## Reading a finished run

1. **Find the run.**
   - `gh pr checks <n> --json name,state,link`; the link of each job is `.../actions/runs/<run id>/job/<job id>`.
   - A run takes about 3.5 minutes (Firefox and WebKit are the slowest, so each is split into two jobs, `1/2` and `2/2`); `gh pr checks <n> --watch` waits for it.
   - `DeepScan` and `security/snyk (yairEO)` are outside services, not this workflow: report their state as it is. `Playwright report` is a status that the `report` job sets, red when any test job failed.

   Done when every check has a final state.
2. **Get the counts.**
   - `gh run view <run id>` lists, under ANNOTATIONS, one notice per test job: `N passed`, `N skipped`, and `N flaky` or `N failed` followed by the test names.
   - An `X` annotation with an error in a green run is the first attempt of a flaky test.
   - A job with no notice (it stopped before its tests, or the annotations were cut): read its log, `gh api repos/yairEO/tagify/actions/jobs/<job id>/logs`, searched for `flaky`, `passed`, `failed`, `Page crashed` and `Expected to fail, but passed`.

   Done when you hold the passed and flaky counts of `chromium`, `firefox` and `webkit` (both halves), `dist` and `fuzz`.
3. **Classify every result that is not a plain pass**, with the table below. Done when each one has a row and an action.
4. **Report** per job: passed, flaky, failed, and the name and class of every flaky or failed test. "All green" alone is an incomplete report.

| What you see | What it is | Action |
|---|---|---|
| A step before "Run the tests" failed, e.g. "Initialize containers" could not pull the image | the runner's network, not a test | `gh run rerun <run id> --failed`, then read the new attempt |
| The step "Check that the image fits the Playwright version" failed | `@playwright/test` was updated, but the image in `.github/workflows/tests.yml` was not | change the tag of the image, there and in `shuffled.yml`, to the version that the error names, in the same pull request |
| A job of the weekly workflow `Shuffled tests` failed | a test that depends on the one before it, or a flaky test: this workflow never retries | run the command that the summary page of the run shows, then `tagify-test-timing`. A pass there does not clear the test, since which tests share a page also depends on their timing: read its error and the snapshot of its page, in the artifact `failures-<browser>` of the run |
| The `rules` job failed | a test uses a banned call, or a renamed or deleted test left a scenario without its test | its log names the line or the scenario; `pnpm run check:tests` repeats it locally |
| `Expected to fail, but passed.` | a marked defect is fixed, or the test no longer reaches it | remove the mark in this pull request; see `tagify-fix-known-defect` |
| Fails on CI's Linux, passes locally | usually a font-dependent size or a slower timer | `tagify-browser-differences` |
| The `fuzz` job failed | a random sequence broke the model; not retried, since a retry draws another sequence | report the shrunk sequence with its `seed` and `path` from the log; the header of `tests/fuzz.spec.js` says how to replay it |
| Flaky, listed under known noise | normal | name it in the report |
| Any other flaky test | a finding | report it by name and error; diagnosis is `tagify-test-timing` |
| No check of this workflow, and `gh pr view <n> --json mergeable` says `CONFLICTING` | GitHub runs no `pull_request` workflow while the pull request conflicts with `next` | rebase onto `origin/next`, push with `--force-with-lease`, and read the new run |
| No check of this workflow at all | the change touches only files that `paths-ignore` of `tests.yml` lists (documentation, skills, plans) | report that there is no run; nothing is waiting |
| `DeepScan` reports new issues | a static finding in the diff: a repeated `var` (#1537), a `case` that falls through (#1543) | fix it; where the code is meant that way, say so in the code with the comment the rule knows (`// falls through` before the next `case`), so that nothing has to be dismissed on DeepScan |
| A cancelled run on `next` | superseded by a later push (`concurrency` in `tests.yml`) | read the later run |

## Known flaky tests (as of 2026-12-14)

No noise is known. The Firefox test `#1482 Backspace on a new line after a tag on its own line removes the line break and then the tag` (`tests/mix-mode.spec.js`) crashed Firefox's page (`Error: Page crashed`) in its first attempt in 6 runs of 4 and 5 December, every time at a locator assertion on the open list; it has not crashed since 5 December 13:22 UTC, and since the change `fix-mix-mode-removing` it reads the list through `t.run()`. A `Page crashed` in it or in any other test is a finding: name the line it crashed at.

Findings that recur, undiagnosed: report each time one appears, and say that it recurs.

- **Chromium, `#563 custom classNames replace the default ones everywhere`** (`tests/templates.spec.js`): flaky in 3 of the 11 runs of 4 and 5 December, with the tag `a` missing, and again on #1544.
