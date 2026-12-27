# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1696 …" to `tests/select-mode.spec.js`, and see them fail without the fix. (2026-12-27, the first six tests, in three engines: 18 failed on the code before, 18 passed with the fix. The later ones came from the reviews.)
- [x] 2. Fix the comparison in `onFocusBlur`.
- [ ] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find.
- [ ] 4. Run all tests in the three engines and against the build, on CI.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
