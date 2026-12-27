# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Look for evidence from real phones, and compare the old code, the new code and a desktop user agent in the situations of `design.md`.
- [x] 2. Fix `src/parts/events.js`, and add the tests to the group "Chrome on Android" of `tests/mix-mode.spec.js`. (Taking out each condition of the fix makes the test that names it fail.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (`/code-review` found that the `beforeRemoveTag` hook lost the focus and the caret, that a deletion by a program still lost the tag, and that a tag already leaving was removed twice. `ponytail-review` found the removal written twice: the shared code does it now. `tagify-review` then found two faults with a late `beforeKeyDown` hook. All are fixed, with tests. A last `tagify-review` of these additions found nothing to change.)
- [x] 4. Run all tests on CI. (Green: 7,030 passed, 179 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1713), read its CI run, and archive this change in it.
