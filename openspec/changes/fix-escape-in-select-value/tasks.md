# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1639 …" to `tests/select-mode.spec.js`, and see them fail in Chromium without the fix.
- [x] 2. Fix `onFocusBlur`, `onEditTagkeydown` and `replaceTag`, and describe it in `tagify-internals`.
- [x] 3. Review with `tagify-review` by an agent that did not write the change, `/code-review` and `ponytail-review`, and work in what holds. (`design.md`, "Review".)
- [x] 4. Run the whole suite in the three browsers, the built bundle and the fuzz tests, by the CI run of the pull request. (519d25b: 6,398 passed, 143 skipped, none flaky.)
- [x] 5. Read that run, and archive this change in the pull request. (#1676, 2026-12-26.)
