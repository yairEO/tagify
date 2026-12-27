# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onKeydown()`, and add the tests "#1690 ..." to `tests/mix-mode.spec.js`. (On the old code all of them fail but the one with selected text, and in Firefox the other one in a shadow root, which guard what already worked. Each condition of the fix, taken out, makes a test fail.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (Of commit be693d0. `/code-review` and `tagify-review` suspected that Delete does nothing in a shadow root when a selection starts at a readonly tag; it does delete there, in the three engines, and a test now shows it. `/code-review` also suspected a caret one character off after an edit in a shadow root; with the styles of Tagify loaded there it is not. `tagify-review`: two tests passed on the old code, and now also check that the tag is the same element. `ponytail-review`: use `ZERO_WIDTH_CHAR`, done. `tagify-review` again, of the final code, commit 79bfb36: nothing to fix in `src/`, one test and some sentences of this plan corrected.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (CI on 79bfb36, green: 7,532 passed, 181 skipped, none flaky. The new tests: 960 passed.)
- [x] 5. Open the pull request into `next` (#1748), read its CI run, and archive this change in it.
