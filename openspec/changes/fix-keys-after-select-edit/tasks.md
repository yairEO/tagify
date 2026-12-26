# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1649 …" to `tests/select-mode.spec.js`, and see them fail without the fix. One of them, Tab after a saved text, and the tests of a modal dialog, a slow click, a click in the input and the header of the list passed before too: they guard what the first versions of the fix broke. Each condition of the fix was taken out in turn, and a test failed each time.
- [x] 2. Fix `onEditTagBlur` and `onWindowKeyDown`, and describe it in `tagify-internals`.
- [x] 3. Review with `tagify-review` by an agent that did not write the change, `/code-review` and `ponytail-review`, and work in what holds. (`design.md`, "Review": three agents and three runs of `/code-review`, the last on 39bf765, which found nothing. The last fix is the one line that the third agent proposed and tried.)
- [x] 4. Run the whole suite in the three browsers, the built bundle and the fuzz tests, by the CI run of the pull request. (39bf765: 6,382 passed, 148 skipped, none flaky.)
- [x] 5. Read that run, and archive this change in the pull request. (#1668, 2026-12-26.)
