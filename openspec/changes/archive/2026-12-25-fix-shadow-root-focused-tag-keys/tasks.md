# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests to `tests/keyboard.spec.js` and `tests/readonly.spec.js`, and see each fail in the three engines without the fix. (11 tests, 33 failures without it, 33 passes with it.)
- [x] 2. Fix `onWindowKeyDown`, the list's `onKeyDown`, and `setReadonly`, which was added to the issue on 2026-12-25. Add the row to "Fixed since" in `decisions.md`, and the trait to `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by an agent that did not write the change. (Four findings, each tried in Chromium: all are older behaviour of the page, recorded in `design.md`. A second `/code-review`, of the whole change with `setReadonly`, found the locked field and the lost focus: both fixed, with a test each. A third found two gaps in those fixes: Backspace reached the browser, and a field created locked kept a focus it had not noticed. Both fixed.)
- [x] 4. Open the pull request into `next` (#1632), read its CI run, and archive this change in it. (CI green, no flaky test: 5,995 passed, 142 skipped.)
