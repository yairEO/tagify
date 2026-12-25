# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1626 …" to `tests/api.spec.js`, and see them fail in the three engines without the fix. (All failed: Chromium threw or kept the edit, Firefox and WebKit left `state.editing` set. The test of the refused text came later and fails in Chromium only.)
- [x] 2. End the edit in `removeAllTags()`. Say in the README what happens to the typed text, and add the row to "Fixed since" in `decisions.md`.
- [x] 3. Review with `/code-review`. (An agent that did not write the change. Two findings in Chromium, both reproduced and fixed with a test: `change` fired with the dropped text in mix mode, and a refused text in the input became a tag.)
- [x] 4. Review with `tagify-review` and with the instructions of `ponytail-review`. (By two agents that did not write the change: no defect in `src/`. They corrected two sentences of this plan and found the cases that `design.md` records.)
- [x] 5. Run the whole suite in the three engines and on the built bundle. (5,966 passed, 142 skipped, none failed.)
- [x] 6. Make three of the tests wait for the timers of the edit, the key and Enter. (They were flaky in the first two CI runs; then each passed 120 of 120 times in each of the three engines.)
- [x] 7. Open the pull request into `next` (#1638), read its CI run, and archive this change in it. (CI green, no flaky test in the third run: 5,971 passed, 142 skipped.)
