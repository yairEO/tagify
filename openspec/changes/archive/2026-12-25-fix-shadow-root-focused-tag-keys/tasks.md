# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests to `tests/keyboard.spec.js` and `tests/readonly.spec.js`, and see each fail in the three engines without the fix. (16 tests. Each fails without its part of the fix.)
- [x] 2. Fix `onWindowKeyDown`, the list's `onKeyDown`, and `setReadonly`, which was added to the issue on 2026-12-25. Add the row to "Fixed since" in `decisions.md`, and the trait to `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by an agent that did not write the change. (Four findings, each tried in Chromium: all are older behaviour of the page, recorded in `design.md`. A second `/code-review`, of the whole change with `setReadonly`, found the locked field and the lost focus: both fixed, with a test each. A third found two gaps in those fixes: Backspace reached the browser, and a field created locked kept a focus it had not noticed. Both fixed.)
- [x] 4. Open the pull request into `next` (#1632), read its CI run, and archive this change in it. (CI green, no flaky test: 5,995 passed, 142 skipped.)
- [x] 5. Review the final code with `tagify-review` alone, by an agent that did not write it: the earlier one read the first version only. (Five findings. Enter on tags that cannot be edited is fixed, a test was added for unlocking, the closing list is noted in `proposal.md`, and two older faults of the list in a locked field are recorded in `design.md` (#1645). A `/code-review` of that fix found that it kept Enter from opening the list in select mode: fixed, with a test.)
