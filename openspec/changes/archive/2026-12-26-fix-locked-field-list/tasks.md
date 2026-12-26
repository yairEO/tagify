# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1645 …" to `tests/readonly.spec.js`, and see them fail in the three engines without the fix.
- [x] 1b. Take out each part of the fix in turn, in the three engines. (Without `_s.disabled`, `hide()`, the cleared `state.hasFocus` or the removed focus class, a "#1645 …" test fails at the assertion that names it. The `setReadonly` row of "the keys on a focused tag …" guards what already worked; it fails without the older `_s.readonly`.)
- [x] 2. Fix `dropdown.show()` and `setReadonly()`, and the README row.
- [x] 3. Review with `/code-review` (no findings), `tagify-review` and `ponytail-review` (one agent that did not write the change), on the first commit of the pull request. They found no bug: the README now names the exception of a manual list, the test also checks the focus class, and the rest is under "Left alone" in `design.md`. `src/` did not change after them.
- [x] 4. Run all tests in the three engines and against the build, on CI. (Green: 6,285 passed, 143 skipped, 1 flaky: Chromium, `#563 custom classNames …`, the recurring one that `tagify-ci-and-prs` lists.)
- [x] 5. Open the pull request into `next` (#1660), read its CI run, and archive this change in it.
