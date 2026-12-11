# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time. "Exits 0" means the exit code of that command.
2. The only file under `src/` you change is `src/tagify.js`, and only by applying `reference/replace-tag.patch`. Do not edit `dist/` or `docs/`.
3. In `tests/`, you remove one `test.fail` line, as task 2.3 says. Do not change an assertion, and do not add `test.skip` or `test.fixme`.
4. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output.
5. Never commit, push or tag, except in a task marked **(maintainer)**.

## 1. Part 1: key handling

- [x] 1.1 Apply `reference/key-handling.patch` to `src/parts/events.js` and `src/parts/suggestions.js` (14 lines added). Done on 2026-11-30; the change is in the working tree, not committed.

- [x] 1.2 In the test files, remove the three expected-failure marks for this cause and add the tests for the `beforeKeyDown` hook and for Enter in select mode. Done in `openspec/changes/archive/2026-12-05-overhaul-test-suite/reference/tests/` (`add-tags`, `validation`, `dropdown`, `keyboard`, `select-mode`); they reach `tests/` when group 1 of that change is applied.

- [x] 1.3 After group 1 of `overhaul-test-suite` was applied: run `git apply --check --reverse openspec/changes/fix-browser-differences/reference/key-handling.patch`, then `pnpm run test:browsers`. Verify: both exit 0. (The first proves the fix is still in `src/`; the second runs its tests in the three engines.)

- [x] 1.4 **(maintainer)** Commit `src/parts/events.js` and `src/parts/suggestions.js` as `fix: Handle Enter and Tab once, whenever the beforeKeyDown hook answers`, in the same pull request as group 1 of `overhaul-test-suite` or directly after it.

## 2. Part 2: `replaceTag()` during an edit

- [x] 2.1 Check the starting state. Verify all of: `tests/edit-tags.spec.js` exists; `git status --short -- src/tagify.js` prints nothing; `pnpm run test:browsers` exits 0; `git apply --check openspec/changes/fix-browser-differences/reference/replace-tag.patch` exits 0.

- [x] 2.2 Run `git apply openspec/changes/fix-browser-differences/reference/replace-tag.patch`. Verify: `git diff --numstat -- src/tagify.js` prints one line that starts with `6` then `0`.

- [x] 2.3 Run `pnpm run test:browsers`. It is expected to exit 1 now, with exactly one kind of failure: `Expected to fail, but passed.` for `#1367 on a tag that is being edited, ends the edit and leaves the new data` in Chromium, and for any other test that was marked for this cause since. If a test fails in another way, stop (rule 4). Then, in each reported test, delete its `test.fail(…)` line and the empty line after it; in `tests/edit-tags.spec.js` it starts with `test.fail(browserName == 'chromium', 'in Chromium it throws "NotFoundError`. Where `browserName` is no longer used in a test after that, remove it from the test's parameters. Verify: `pnpm run test:browsers` exits 0.

- [x] 2.4 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0, and `git status --short -- dist docs index.html` prints nothing afterwards.

- [x] 2.5 (Done in pull request #1523, merged into `next` on 2026-12-05 with all four checks passing.) **(maintainer)** Commit as `fix: Let replaceTag() replace a tag that is being edited`, push, and open a pull request into `next`. Verify: the checks `chromium`, `firefox`, `webkit` and `dist` pass.

## 3. For the maintainer

- 3.1 **(maintainer)** Dropped by the maintainer on 2026-12-11, who relied on the three engines of the automated suite: In desktop Firefox, on the demo page of the last release (which does not have the fix): type a word and press Enter with `tagify.on('add invalid', console.log)` in the console. Note in `design.md`, under "Not verified", whether `add` fired once or `add`, `invalid`, `add`. Either way the fix stays: the cases with a hook need it.

- [x] 3.2 **(maintainer)** (Confirmed on 2026-12-11.) Mention in the release notes: a `beforeKeyDown` hook that rejects now stops Enter and Tab.
