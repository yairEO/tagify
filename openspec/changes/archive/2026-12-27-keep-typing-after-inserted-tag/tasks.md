# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `injectAtCaret()` and `appendMixTags()`, remove the mark, and add the tests "#1723 …" to `tests/paste.spec.js` and `tests/mix-mode.spec.js`, with one for a field created readonly and one for normal mode. (On the old code each "#1723" test fails in at least one engine. Without each of the three conditions of `placeCaretAfterInsert()`, the test that names it fails.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (They found that the caret was not placed after an empty text node at the end; fixed, with a test. After that fix `tagify-review` and `ponytail-review` ran again on the whole change and found no fault in the code, only a wrong reason in `design.md`, corrected.)
- [x] 4. Run all tests on CI. (Green: 7,186 passed, 179 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1730), read its CI run, and archive this change in it.
