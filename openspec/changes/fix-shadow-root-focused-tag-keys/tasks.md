# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests to `tests/keyboard.spec.js` and `tests/readonly.spec.js`, and see each fail in the three engines without the fix. (8 tests, 24 failures without it, 24 passes with it.)
- [x] 2. Fix `onWindowKeyDown`, the list's `onKeyDown`, and `setReadonly`, which was added to the issue on 2026-12-25. Add the row to "Fixed since" in `decisions.md`, and the trait to `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by an agent that did not write the change. (Four findings, each tried in Chromium: all are older behaviour of the page, recorded in `design.md`.)
- [ ] 4. Run all tests, open the pull request into `next`, read its CI run, and archive this change in it.
