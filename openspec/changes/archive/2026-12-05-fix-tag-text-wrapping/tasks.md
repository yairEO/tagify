# Tasks

## Rules for whoever applies these tasks

1. Work in the worktree and on the branch the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`): it is made from `origin/next` and already holds this change folder in its own commit. Run every command from its root, one at a time, without pipes. "Exits 0" means the exit code of that command.
2. The files you change, and only these:
   - `src/tagify.css`, only by applying `openspec/changes/fix-tag-text-wrapping/reference/tag-text-on-one-line.patch`;
   - `tests/recipes.spec.js` and `tests/templates.spec.js`, only by applying `openspec/changes/fix-tag-text-wrapping/reference/remove-marks.patch`;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, one row, as task 2.4 says;
   - this file, to tick tasks.

   Do not edit `dist/`, `docs/`, `index.html` or `README.md`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
3. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output. A failure that this file announces as expected is not a failure; any other one is.
4. Never commit, push or open a pull request. The session that orchestrates does that (`tagify-ci-and-prs`).
5. Run each engine as its own command, in the foreground. A complete run of one engine takes about 3 minutes.

## 1. Apply the fix

- [x] 1.1 Check the starting state. Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git log -1 --format=%s` prints `docs(openspec): Plan the change fix-tag-text-wrapping`; `git apply --check openspec/changes/fix-tag-text-wrapping/reference/tag-text-on-one-line.patch` exits 0; `git apply --check openspec/changes/fix-tag-text-wrapping/reference/remove-marks.patch` exits 0. (Done on 2026-12-05 by the orchestrating session; the maintainer applied the patches by hand on `fix/tag-text-wrapping`, after the plan commit `7a6fa54`.)

- [x] 1.2 Run `git apply openspec/changes/fix-tag-text-wrapping/reference/tag-text-on-one-line.patch`. Verify: `git diff --numstat -- src/tagify.css` prints one line, `4`, `2`, `src/tagify.css`. (Done on 2026-12-05 by the maintainer: `4`, `2`, `src/tagify.css`.)

- [x] 1.3 Run `pnpm exec playwright test tests/templates.spec.js tests/recipes.spec.js --project=chromium --project=firefox --project=webkit`. It is expected to exit 1, with exactly 9 failures, every one of them `Expected to fail, but passed.`: these 3 tests in each of the 3 engines.
  - `with a \`max-width\` on the tags, the text of a long tag of several words stays on one line and is cut with an ellipsis` (`tests/templates.spec.js`)
  - `FAQ: Single-row tags with horizontal scrollbar, 30 tags of two words stay in one row, each one line high, and the field scrolls` (`tests/recipes.spec.js`)
  - `FAQ: Render tags in one single line, 60 tags of two words stay in one row, each one line high` (`tests/recipes.spec.js`) (Done on 2026-12-05 in the scratch worktree of the prototype: the three tests failed for the reasons of their marks without the fix and passed with it, in the three engines. On the branch the two patches were applied together, so this run was not repeated there.)

  Verify: the summary says `9 failed`, and the 9 failures are exactly these. Any other failure, or another message, is a stop (rule 3).

## 2. Remove the marks and prove it

- [x] 2.1 Run `git apply openspec/changes/fix-tag-text-wrapping/reference/remove-marks.patch`. Verify: `git diff --numstat -- tests` prints two lines: `4`, `11`, `tests/recipes.spec.js`, and `0`, `2`, `tests/templates.spec.js`. (Done on 2026-12-05 by the maintainer: `4`, `11` and `0`, `2`.)

- [x] 2.2 Run `pnpm exec playwright test --project=chromium`, then `pnpm exec playwright test --project=firefox`, then `pnpm exec playwright test --project=webkit`. Verify: each exits 0, and no summary says `failed`. Together they run the suite that `pnpm run test:browsers` runs (on 2026-12-05: 2,933 passed and 64 skipped in all). If a test fails, run that test alone in that engine with `--repeat-each=20 --retries=0`: report both results and stop. The flaky tests that `tagify-ci-and-prs` lists, `#563 custom classNames replace the default ones everywhere` among them, are reported like any other failure; the orchestrating session decides. (Done on 2026-12-05: Chromium 981 passed, 18 skipped; Firefox 980 passed, 19 skipped; WebKit 972 passed, 27 skipped; each exit 0.)

- [x] 2.3 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0, and `git status --short -- dist docs index.html` prints nothing afterwards. (Done on 2026-12-05: 982 passed, 17 skipped, exit 0; the build output restored.)

- [x] 2.4 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of the section "Fixed since", add this row after the last one, with the day you apply it in place of `YYYY-MM-DD`: (Done on 2026-12-05.)

  ```
  | YYYY-MM-DD | deferred 4.10, 4.12, 4.13 (decision 44) | The text of a tag no longer wraps (`white-space: pre` keeps its spaces), the field is at most as wide as its container, and a select-mode value shrinks to the field: a tag wider than the field, or than a `max-width` given to the tags, is one line high and cut with an ellipsis (the change `fix-tag-text-wrapping`) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `1`, `0` and the path.

- [x] 2.5 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same command with the argument `deferred`. Verify: both exit 0. (Done on 2026-12-05: both exit 0.)

- [x] 2.6 Run `git status --short`. Verify: it lists exactly these 5 files as modified, and nothing else: `src/tagify.css`, `tests/recipes.spec.js`, `tests/templates.spec.js`, `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, `openspec/changes/fix-tag-text-wrapping/tasks.md`. (Done on 2026-12-05.)

## 3. For the maintainer

- [x] 3.1 **(maintainer)** In a desktop browser (Chrome, Firefox and Safari if at hand), on the branch's `index.html` served after `pnpm run test:dist` or on a page that loads `src/tagify.css`: add a tag of several words longer than the field, choose a long option in a select-mode field, and edit the long tag. Note in `design.md`, under "Not verified", what you saw. (Done on 2026-12-05: the maintainer checked the demo page of the branch in desktop Chrome and found it right; recorded in `design.md`.)

- [x] 3.2 **(maintainer)** Decide whether the scenarios of `specs/tag-layout/spec.md` that no test covers yet (a field without a width stays in its container; a long select-mode value stays in the field) get tests, in this pull request or later. Record the answer here. (Decided on 2026-12-05: yes. Three tests added in the pull request of the branch `test/tag-layout`: in `tests/templates.spec.js` "a field without a width of its own stays inside its container, and a long tag of several words is cut with an ellipsis" and the same "of one word", in `tests/select-mode.spec.js` "a long value stays inside the field, on one line, and is cut with an ellipsis". All three fail against the stylesheet from before the fix.)

- [x] 3.3 **(maintainer)** Put this line in the release notes, as a visible change, not a breaking one (decided on 2026-12-05):

  > The text of a tag no longer wraps, and the field is no longer wider than its container: a tag wider than its max-width (by default the width of the field) is cut with an ellipsis, also when it has spaces. To get the old behaviour back: `.tagify { max-width: none }` and `.tagify__tag > div > * { white-space: pre-wrap }`.

  (Done on 2026-12-05: the line is ready in pull request #1530, for the notes of the next release.)

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-tag-text-wrapping` (the folder is not on `next` yet).
- The orchestrating session commits groups 1 and 2 as one commit, `fix(css): Keep the text of a tag on one line`, and opens the pull request into `next` (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
