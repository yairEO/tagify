# Tasks

Recorded on 2026-12-25, after the work, by the session that did it. No applier was used, so there are no rules for one. The ticks say what was done, in the order it was done.

## 1. The shadow root (#1591)

- [x] 1.1 Reproduce the lost paste in Chromium in normal, mix and select mode and in a tag being edited. Verified: the text was missing in the first three, and in the page outside the shadow root in the last.
- [x] 1.2 Add `getCaretRange()` and use it in `onPaste` and `onEditTagPaste`, with six tests. Verified: the six fail in Chromium without the fix and pass with it, also 10 times in a row.
- [x] 1.3 Have it reviewed. Verified: three findings (`design.md`, "Review"); the focus is fixed with two tests, which failed on the version before.
- [x] 1.4 Work in the failures of Firefox and WebKit on CI: `collapse()` in `placeCaretAfterNode()`, and the insertion only while the focus is in the field, with one test. Verified: CI green at 95ad7ab.

## 2. Mix mode

- [x] 2.1 Reproduce both defects on the sources of `origin/next`, outside a shadow root. Verified: the tag `aa` became `bb`, and `ab` became `abXX`.
- [x] 2.2 Fix both in `onPaste`, with four tests. Verified: the four fail in Chromium without the fix and pass with it.
- [x] 2.3 Have it reviewed. Verified: no important findings.
- [x] 2.4 Review the combined version with the instructions of `ponytail-review`, and work in what holds (`design.md`, "Review"). Verified: the new test fails without `getCaretRange()` in `onPaste`, and the paste of a mention in five setups gives the same field, content and events with and without the removed code.
- [x] 2.5 Save the caret at the moment of the paste, with 22 tests of a late `hooks.beforePaste` in place of the three of 1.3 and 1.4. Verified: 12 of the 16 in the table fail in Chromium on the version before, and all pass with it. The reviews of the first forms led to the other six, and to one of an ordinary paste into an empty field.

## 3. Records

- [x] 3.1 Add two rows to "Fixed since" of `decisions.md`, and correct `tagify-browser-differences`. Verified: `pnpm run check:tests` passes, with 10 marks, as before.

## 4. Proof and pull request

- [x] 4.1 Prove it. `pnpm run test:fix` could not run: the machine had only Chromium, of another version than the pinned Playwright. Instead the `paste`, `mix-mode`, `edit-tags` and `focus` specs ran there (357 passed), and CI ran everything.
- [x] 4.2 Open the pull request into `next` and read its CI run. (#1614 at 1b29646: chromium 1,381 passed, firefox 680 + 698, webkit 676 + 686, dist 1,382, fuzz 5; none flaky.)
- [x] 4.3 Record this change and archive it in the same pull request, after the maintainer asked whether every pull request has a plan.
