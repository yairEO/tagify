# Tasks

Recorded on 2026-12-25, after the work, by the session that did it. No applier was used, and no plan existed before the code.

## 1. Test first

- [x] 1.1 Add the first nine #1589 tests to `tests/select-mode.spec.js`. (In Chromium without the fix eight failed; the ninth, with `maxTags: 1`, is a guard that passes.)

## 2. Fix

- [x] 2.1 Empty the field in `addTags()` only once there is a tag to show, and put the refused text back in an empty field.
- [x] 2.2 Have the diff reviewed with the brief of `tagify-review`, and work in what it finds.

## 3. Records

- [x] 3.1 The README row of `createInvalidTags`, the sentences of `tagify-internals` and `tagify-review`, and the row of "Fixed since" in `decisions.md`.

## 4. Pull request

- [x] 4.1 Open the pull request into `next` (#1615).
- [x] 4.2 Run a code review on it, and fix what holds, each with a test. (Six findings, five held; `design.md`, "Review".)
- [x] 4.3 Ask the maintainer whether the selected value is kept. (2026-12-25: yes, and the refused text is dropped.)
- [x] 4.4 Review it once more, for correctness and needless code, and fix what holds. (One fault, `design.md`, "Review". After it, Chromium locally: 1,384 passed, 18 skipped.)
- [x] 4.5 Prove the code. (The counts are from before the fix of 4.4.) (`pnpm run test:fix` was not run. Locally, Chromium: 1,383 passed, 18 skipped; fuzz: 5 passed. CI on 373b6e0, none flaky: chromium 1,383, firefox 681 + 699, webkit 677 + 687, dist 1,384, fuzz 5. 10 marks, none removed.)
- [x] 4.6 Rebase onto `origin/next` at c272ab9, hold the change against "Worth its lines" of `tagify-review`, and remove what fails it. (`design.md`, "Review". After it, locally: Chromium 1,489 passed, 18 skipped; fuzz 5 passed. The restore for a `validate` that throws came back after that run, with a test.)

## 5. OpenSpec

- [x] 5.1 Write this change afterwards, and archive it in the same pull request.
