# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1672 …" to `tests/mix-mode.spec.js`, and see them fail without the fix.
- [x] 2. Fix the three handlers, and correct the README and `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (All three on the first commit. No defect in `src/`; `tagify-review` found the README row of `beforePaste` and two inexact rows in `design.md`, `ponytail-review` an inexact comment. All corrected; in `src/` only that comment changed after the reviews.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (6,536 passed, 145 skipped, none flaky. The new tests also ran 40 times in the three engines: 760 passed.)
- [x] 5. Open the pull request into `next` (#1678), read its CI run, and archive this change in it.
