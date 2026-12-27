# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1696 …" to `tests/select-mode.spec.js`, and see them fail without the fix. (2026-12-27, the first six tests, in three engines: 18 failed on the code before, 18 passed with the fix. The later ones came from the reviews.)
- [x] 2. Fix the comparison in `onFocusBlur`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27. `/code-review` found two faults of the first version: the typed word "undefined" was dropped in an empty field, and text typed in a template without the class `tagText` was lost; both fixed. One agent did `tagify-review` and `ponytail-review`: it asked for a test of the button in such a template, and for trimming both sides, both done, and for a narrower spec. A last `tagify-review`, on the final `src/` at f8d8ca7, found nothing to fix in the code; what it found is under "Left alone" in `design.md`. An older bug found on the way is #1700.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (6,758 passed, 151 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1699), read its CI run, and archive this change in it.
