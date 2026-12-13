# Tasks

Groups 0, 3 and 4 belong to the session that orchestrates. Groups 1 and 2 are for an applier. For everyone:

- Tick a task as soon as its Verify holds: change its `- [ ]` to `- [x]`. Task 4.2 commits the ticks.
- A code block inside a task is indented as far as its list item: by two spaces in a task, and by four in a sub-item of a task (4.1). Remove exactly that indentation from every line before you use the text. An empty first line of a block is part of the text.

## Rules for whoever applies groups 1 and 2

1. Work in the folder the brief names; without a brief, in `c:\projects\tagify`. The branch is `chore/faster-ci`, unless the brief names another. Run every command from the root of that folder, one command per shell call, without pipes. Two additions are allowed, and nothing else: when the shell does not keep its working directory between calls, start the call with `cd <folder> && `; to see the exit code, end it with `; echo exit=$?`. "Exits 0" means the exit code of the command itself.
2. When `rtk --version` answers, rtk rewrites the output of `git`, `grep` and `pnpm` (it prints `ok` for no output, and adds lines such as `--- Changes ---`). Run every command of a Verify as `rtk proxy <command>`, so that its output is the one the Verify describes.
3. The files you may change are `package.json`, `pnpm-lock.yaml`, `.github/workflows/tests.yml`, `playwright.config.js`, and this file, only to tick boxes. Nothing under `src/`, `tests/`, `dist/` or `docs/`.
4. Do not run Playwright tests on this machine: the maintainer's instruction. The tests of this change run in CI, in group 3.
5. If a command's exit code or output differs from what its Verify says, stop: leave the working tree as it is and report the task number, the command and its complete output. A Verify that expects exit code 1 (a `grep -c` that counts 0) is not a failure.
6. From the first tick on, `git status --short` lists `openspec/changes/faster-ci-runs/tasks.md` as modified (` M`).
7. Never commit, push or open a pull request.
8. Warnings that `pnpm` prints (for example about a deprecated package) do not matter; only its exit code does.
9. The tools the Verify steps use are all on this machine: `git`, `grep`, `node`, `pnpm`, `python` with the module `yaml`, and `openspec`.

## 0. Before the applier starts (the orchestrating session)

- [x] 0.1 Commit the folder `openspec/changes/faster-ci-runs/`, and nothing else, on the branch `chore/faster-ci`, in one commit with the subject `docs(openspec): Plan the change faster-ci-runs` and no body. Do not push yet. Do not tick 0.1 now: a modified `tasks.md` would fail the check of 1.1. 4.2 ticks it. Verify: `git diff --name-only origin/next HEAD` prints only files under `openspec/changes/faster-ci-runs/`, and `git status --short` lists nothing under that folder.

## 1. The image and the Playwright version

- [x] 1.1 Check the starting state. Run `git branch --show-current`, then `git diff --name-only origin/next HEAD`, then `git status --short`. Verify all of:
  - the first prints `chore/faster-ci`;
  - the second prints exactly these five lines: `openspec/changes/faster-ci-runs/.openspec.yaml`, `openspec/changes/faster-ci-runs/design.md`, `openspec/changes/faster-ci-runs/proposal.md`, `openspec/changes/faster-ci-runs/specs/continuous-integration/spec.md`, `openspec/changes/faster-ci-runs/tasks.md`;
  - the third prints nothing, or only the line `?? .github/copilot-instructions.md` (the maintainer's own file, which stays untracked).

- [x] 1.2 In `package.json`, change the line `    "@playwright/test": "^1.66.0",` to `    "@playwright/test": "1.66.0",` (only the `^` goes). Then run `pnpm install`. Verify all of:
  - `pnpm install` exits 0;
  - `git diff --numstat -- package.json pnpm-lock.yaml` prints exactly two lines: `1	1	package.json` and `1	1	pnpm-lock.yaml`;
  - `git diff -U0 -- pnpm-lock.yaml` shows exactly one removed line `        specifier: ^1.66.0` and one added line `        specifier: 1.66.0`;
  - `pnpm install --frozen-lockfile` exits 0.

- [x] 1.3 In `.github/workflows/tests.yml`, the job `test` has the line `    timeout-minutes: 15`, an empty line, and then `    strategy:`. Insert the block below directly after the line `    timeout-minutes: 15`. Because the block starts with an empty line and ends with a line of text, the result is: `timeout-minutes`, an empty line, the block's text, the empty line that was already there, `strategy:`.

  ```yaml

      # the browsers of Playwright with the system libraries they need, ready-made: nothing is installed during the run.
      # Its tag must name the version of @playwright/test in package.json; the step "Check that the image fits" fails otherwise
      container:
        image: mcr.microsoft.com/playwright:v1.66.0-resolute
        # the user who owns the runner's workspace. As root with the runner's home folder, Firefox does not start
        options: --user 1001
  ```

  Verify: `grep -n -E "timeout-minutes: 15|playwright:v1.66.0-resolute|options: --user 1001|^    strategy:" .github/workflows/tests.yml` prints four lines, in this order: `timeout-minutes: 15`, the image, the options, `strategy:`.

- [x] 1.4 In the same file, in the matrix of the job `test`:
  - change the comment `        # the projects of playwright.config.js, and the browser each one needs` to `        # the projects of playwright.config.js`;
  - in each of the five lines that follow `include:`, delete `, browser: <name>`, keeping the indentation. For example, `          - { project: dist, browser: chromium }` becomes `          - { project: dist }`. The five lines become `- { project: chromium }`, `- { project: firefox }`, `- { project: webkit }`, `- { project: dist }` and `- { project: fuzz }`, in that order.

  Verify: `grep -c -E "browser:|matrix\.browser|Install the browser|browser each one" .github/workflows/tests.yml` prints `2`. Those are the two lines of the step "Install the browser", which 1.5 removes.

- [x] 1.5 In the same file, the job `test` contains these lines, and they occur once in the file:

  ```yaml
        - run: pnpm install --frozen-lockfile

        - name: Install the browser
          run: pnpm exec playwright install --with-deps ${{ matrix.browser }}
  ```

  Replace them with these lines:

  ```yaml
        - run: pnpm install --frozen-lockfile

        # the browsers of the image must be those of the Playwright version in pnpm-lock.yaml.
        # After an update of @playwright/test, change the tag of the image above to the same version
        - name: Check that the image fits the Playwright version
          run: |
            image=$(node -p "JSON.parse(require('fs').readFileSync('/ms-playwright/.docker-info', 'utf8')).driverVersion")
            installed=$(pnpm exec playwright --version)
            if [ "$installed" != "Version $image" ]; then
              echo "::error::The image has the browsers of Playwright $image, but $installed is installed. Change the tag of the image in .github/workflows/tests.yml to v${installed#Version }-resolute"
              exit 1
            fi
  ```

  Verify all of:
  - `grep -c -E "browser:|matrix\.browser|Install the browser|browser each one" .github/workflows/tests.yml` prints `0` and exits 1 (rule 5: expected);
  - `grep -c "pnpm install --frozen-lockfile" .github/workflows/tests.yml` prints `2`;
  - `python -c "import yaml; w=yaml.safe_load(open('.github/workflows/tests.yml')); t=w['jobs']['test']; print(t['container']['image'], t['container']['options'], [s.get('name') for s in t['steps']], 'container' in w['jobs']['report'])"` prints exactly `mcr.microsoft.com/playwright:v1.66.0-resolute --user 1001 [None, None, None, None, 'Check that the image fits the Playwright version', 'Build the bundle', 'Run the tests', 'Hand the results to the report job'] False`.

## 2. Four tests at a time in CI

- [x] 2.1 In `playwright.config.js`, directly after the line `    retries: process.env.CI ? 2 : 0,`, insert these two lines:

  ```js
      // in CI, 4 tests at a time: the runners have 4 cores, and a test spends most of its time waiting for the page
      workers: process.env.CI ? 4 : undefined,
  ```

  Verify: `node -p "process.env.CI='1'; require('./playwright.config.js').workers"` prints `4`, and `node -p "delete process.env.CI; require('./playwright.config.js').workers"` prints `undefined`.

- [x] 2.2 Check the whole change. Verify all of:
  - `git diff --name-only` prints exactly these five lines: `.github/workflows/tests.yml`, `openspec/changes/faster-ci-runs/tasks.md`, `package.json`, `playwright.config.js`, `pnpm-lock.yaml`;
  - `openspec validate faster-ci-runs` exits 0.

## 3. The run of the pull request (the orchestrating session)

Run each `git` and `gh` command below as `rtk proxy <command>` when `rtk --version` answers (`tagify-ci-and-prs` says why). `<run id>` is the number after `/runs/` in the run's URL; `<job id>` is the number after `/job/`.

- [x] 3.1 Make two commits on `chore/faster-ci`, staging by path (`git add <path>`):
  - `package.json`, `pnpm-lock.yaml` and `.github/workflows/tests.yml`, with the subject `chore(ci): Run the tests in the Playwright image` and this body:

    ```
    The test jobs installed their browser with its system packages in
    every run; for WebKit that took 7 of the 14 minutes of a run. They
    now run in Playwright's image for the locked version, which holds
    the browsers and their libraries, and a step fails the job when the
    image and the installed Playwright differ. @playwright/test is
    pinned, so that only a deliberate edit moves it away from the image.
    ```

  - `playwright.config.js`, with the subject `chore(ci): Run 4 tests at a time in CI` and this body:

    ```
    Without a setting, Playwright used half of the runner's 4 cores. A
    test spends most of its time waiting for the page, so 4 at a time
    finish a job sooner. In a separate commit, so that it can be
    reverted alone if it makes tests flaky.
    ```

  `tasks.md` stays uncommitted until 4.2. Push with `git push -u origin chore/faster-ci`. Write this body to a file outside the repository, `../faster-ci-pr.md`:

  ```
  ## What this changes

  | File | Change |
  |---|---|
  | `.github/workflows/tests.yml` | the test jobs run in `mcr.microsoft.com/playwright:v1.66.0-resolute`; the step "Install the browser" is gone; a new step checks that the image fits the installed Playwright |
  | `package.json`, `pnpm-lock.yaml` | `@playwright/test` pinned to `1.66.0` |
  | `playwright.config.js` | `workers: 4` in CI; nothing changes locally |

  Nothing in `src/` or `dist/` changes. The plan is `openspec/changes/faster-ci-runs/`.

  ## Why

  A run took 14 min 40 s (run 48867660723): WebKit spent 7 min installing itself, and every job ran 2 tests at a time on 4 cores.

  ## Checked before opening

  Nothing runs locally, by the maintainer's instruction. The runs of this pull request are measured below.
  ```

  Open the pull request with `gh pr create --base next --title "chore: Run the CI tests in the Playwright image, 4 at a time" --body-file ../faster-ci-pr.md`. Verify: `gh pr view --json baseRefName --jq .baseRefName` prints `next`.

- [x] 3.2 Wait for the run of the pull request. `gh run list -b chore/faster-ci -L 1` gives `<run id>`; `gh run watch <run id> --exit-status` waits until it ends. Read the run as `tagify-ci-and-prs` says ("Reading a finished run"). `gh run view <run id> --json jobs --jq '.jobs[] | [.name, .databaseId] | @tsv'` gives the `<job id>` of each job, and `gh api repos/yairEO/tagify/actions/jobs/<job id>/logs` prints its log. Verify all of:
  - the five test jobs and `report` passed;
  - the log of each of the five test jobs contains `using 4 workers` (without the setting it would say `using 2 workers`);
  - in each test job, the step "Check that the image fits the Playwright version" passed, and no step is named "Install the browser" (`gh run view <run id> --json jobs --jq '.jobs[].steps[].name'`).

  If "Check that the image fits" fails, stop and report its error: the image and the lockfile disagree, or `/ms-playwright/.docker-info` is not where Playwright 1.66.0 writes it.

- [x] 3.3 Run the workflow twice more on the same commit. `gh run rerun <run id>` starts attempt 2 of the same run, and `gh run watch <run id> --exit-status` waits for it. Then do the same for attempt 3. Read each attempt with `gh run view <run id> --attempt <n>` (`<n>` = 2, 3), as in 3.2. Sort every flaky result of the three attempts into one of three kinds:
  - **noise**: Firefox, `#1482 Backspace on a new line after a tag on its own line removes the line break and then the tag`, with `Error: Page crashed`;
  - **recurring**: one of the two tests under "Findings that recur" in `tagify-ci-and-prs`, in a project that the skill names for it;
  - **new**: anything else.

  Verify: attempts 2 and 3 pass, and no flaky result is new. A new one is a stop: report it to the maintainer by name, project and error. The maintainer decides between keeping 4 workers and treating the test (`tagify-test-timing`), or fewer workers. Report recurring ones in 3.4, as the skill asks.

  Done on 2026-12-13 with a stop. Attempts 1–3 of run 49113786309 passed. Attempt 1 had two new flaky results in Chromium, `dropdown.spec.js` › `#262 #233 in a <textarea>, Enter with no active suggestion …` and `select-mode.spec.js` › `Backspace while the frame of the field has the focus …`; attempts 2 and 3 had none. The maintainer kept 4 workers and had both tests added to "Findings that recur" in 4.1.

- [x] 3.4 Measure. For each attempt `<n>` = 1, 2, 3:
  - the wall time: `gh api repos/yairEO/tagify/actions/runs/<run id>/attempts/<n> --jq "[.run_started_at,.updated_at]|@tsv"` prints two times; the wall time is the second minus the first;
  - the seconds of each job and of its step "Run the tests": `gh api repos/yairEO/tagify/actions/runs/<run id>/attempts/<n>/jobs --jq '.jobs[] | [.name, ((.completed_at|fromdate)-(.started_at|fromdate)), ([.steps[]|select(.name=="Run the tests")|((.completed_at|fromdate)-(.started_at|fromdate))][0])] | @tsv'`. Ignore the line of the job `report`.

  For each number, take the median of the three attempts. Fill in this table, seconds as `<n> s` and the whole run as `<m> min <s> s`. Its "before" columns were measured with the same commands on run 48867660723 of `81c286e`.

  | | Before: job | Before: Run the tests | After: job | After: Run the tests |
  |---|---|---|---|---|
  | chromium | 318 s | 262 s | | |
  | firefox | 488 s | 459 s | | |
  | webkit | 834 s | 391 s | | |
  | dist | 322 s | 278 s | | |
  | fuzz | 166 s | 134 s | | |
  | whole run | 14 min 40 s | | | |

  In `../faster-ci-pr.md`, replace the sentence `The runs of this pull request are measured below.` with `Three runs of this pull request, medians:`, followed by the filled table. Below the table, add one line per flaky result of the three attempts: project, test title, kind (3.3). If there is none, add `No flaky results.`. Then run `gh pr edit --body-file ../faster-ci-pr.md`. Verify: `gh pr view --json body --jq .body` prints the table with every cell filled.

## 4. The skill and the record

- [x] 4.1 Read `.agents/skills/writing-for-agents/SKILL.md`. Then change `.agents/skills/tagify-ci-and-prs/SKILL.md` in three places. `<M>` is the median wall time of 3.4 in minutes, rounded to a whole number. `<slowest>` names the two test jobs with the longest median job time in 3.4, as `Firefox and WebKit` or for example `WebKit and dist`.
  - Replace `A run takes about 11 minutes (Firefox and WebKit are the slowest jobs)` with `A run takes about <M> minutes (<slowest> are the slowest jobs)`.
  - Replace the table row that starts with `| A step before "Run the tests" failed` with this row:

    ```
    | A step before "Run the tests" failed, e.g. "Initialize containers" could not pull the image | the runner's network, not a test | `gh run rerun <run id> --failed`, then read the new attempt |
    ```

  - Directly below that row, insert this row:

    ```
    | The step "Check that the image fits the Playwright version" failed | `@playwright/test` was updated, but the image in `.github/workflows/tests.yml` was not | change the tag of the image to the version that the error names, in the same pull request |
    ```

  Leave everything else in the skill as it is, including the date of "Known flaky tests". Verify: `git diff --numstat -- .agents/skills/tagify-ci-and-prs/SKILL.md` prints `3	2	.agents/skills/tagify-ci-and-prs/SKILL.md`. If `<M>` is 11 and `<slowest>` is `Firefox and WebKit`, the first replacement changes nothing, and it prints `2	1	.agents/skills/tagify-ci-and-prs/SKILL.md` instead.

  Done on 2026-12-13 with `<M>` = 6 and `Firefox and WebKit`. At the maintainer's request (3.3), "Findings that recur" also gained the two tests that were flaky in Chromium, so the Verify printed `5	3	.agents/skills/tagify-ci-and-prs/SKILL.md`.

- [x] 4.2 Do this only after 3.4 is done. A push to the pull request starts a new run even when it changes only `.agents/` and `openspec/`, because GitHub compares the whole pull request with `paths-ignore`, and that run would cancel one still running. First tick 0.1, 4.1 and 4.2 in `tasks.md`: it is committed in this task, so 4.2 is ticked before its Verify. If the Verify then fails, report it and untick 4.2 in a later commit. Make two commits, each with a subject and no body:
  - `.agents/skills/tagify-ci-and-prs/SKILL.md` as `docs(skills): Describe the runs in the Playwright image`;
  - `openspec/changes/faster-ci-runs/tasks.md` as `docs(openspec): Record the applied tasks of faster-ci-runs`.

  Push with `git push`. Verify all of:
  - `git status --short` prints nothing, or only `?? .github/copilot-instructions.md`;
  - `git diff --name-only origin/next HEAD` prints ten lines: the five files of the plan (1.1), the four files of 3.1 and the skill;
  - the run this push starts passes: `gh run list -b chore/faster-ci -L 1` gives its `<run id>`, and `gh run watch <run id> --exit-status` exits 0.

## Workflow follow-up

- After the maintainer merges the pull request, archive the change as `tagify-openspec` says ("Archiving"), in a pull request of its own.
