# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1673 …" to `tests/keyboard.spec.js`, and see them fail without the fix. (The tests of Escape, of the × and of a button hold what a simpler fix would break.)
- [x] 2. Fix the list's `onKeyDown`, and correct the README and `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (Round 1, the three: `/code-review` found that a button inside a tag lost the keys that move the highlight; fixed, with a test. The two others corrected the documents. Round 2, the three on the fixed code: an `<input type="checkbox">` or `type="button"` counts as a field, recorded in `design.md`; only documents changed after it.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (6,576 passed, 145 skipped, none flaky. The new tests also ran 40 times in the three engines: 960 passed.)
- [x] 5. Open the pull request into `next` (#1684), read its CI run, and archive this change in it.
