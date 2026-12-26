# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1670 …" to `tests/mix-mode.spec.js` and `tests/edit-tags.spec.js`, and "#1641 …" to `tests/mix-mode.spec.js`, and see them fail in the engines that have the fault.
- [x] 2. Fix `onFocusBlur()` and `onKeydown()`, and compare old and new code in the situations of `design.md`.
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (All three found that a second `editTag()` on the open tag broke it; the review after that fix found that Backspace could edit another tag. Both fixed, each with a test. A third review, of those two fixes, led to narrowing the second one to tags with an open edit. The rest is under "Recorded, not coded" in `design.md`. The tests "…chosen back in the tag…" and "…a caret placed in the text before…" also pass on the old code: they guard the fix itself.)
- [x] 4. Run the new tests 40 times in the three engines (they passed, after one of them was made to wait for the right list), and all tests on CI. (Green: 6,580 passed, 145 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1688), read its CI run, and archive this change in it.
