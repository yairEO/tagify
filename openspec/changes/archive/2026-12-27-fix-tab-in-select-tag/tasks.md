# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1674 …" to `tests/select-mode.spec.js`, and see them fail without the fix.
- [x] 2. Fix the `Tab` case of `onWindowKeyDown`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (Four rounds. Round 1, and the tests: the first version changed where Tab goes from the tag itself; corrected. Round 2: the list stayed open after leaving from a × that stands last; fixed. Round 3: that fix ran the whole blur, which could add a value back while it was being removed; narrowed. Round 4, on the final code: no fault to fix in `src/`; it corrected the specs and `design.md`, and the case without a `relatedTarget` is recorded there. The two older faults are #1696 and #1697.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (6,659 passed, 145 skipped, none flaky. The new tests also ran 40 times in the three engines: 360 passed.)
- [x] 5. Open the pull request into `next` (#1693), read its CI run, and archive this change in it.
