# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce the issue in the three engines, and find the cause.
- [x] 2. Fix the code, and add the tests to `tests/mix-mode.spec.js`. (Each condition of the fix, taken out, makes a test fail.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (All three of the first version: with a late answer a readonly tag was lost, `change` did not fire, a tag being edited stayed, `remove` fired for a corrected tag, and the placeholder stayed hidden after a tag that was added. `/code-review` and `tagify-review` of commit dafc73e: a late answer deleted unselected bold text, and with a late `beforeKeyDown` hook Backspace did not follow the `backspace` setting. All three of commit fd6bf29: a deletion without a key could be swallowed, and no test had a line break. `/code-review` of commit 8cfbbc6: a deletion without a key could still be swallowed. Each fixed, with a test. `/code-review` and `tagify-review` of commit 36fa8a4, the final code in `src/`: two rare cases, recorded in `design.md`. After the rebase on `next` with #1775, #1778 and #1783, `/code-review` again, of commit ad3b655: two more rare cases, recorded there too. What was not fixed is in `design.md`.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (CI on 36fa8a4, green: 8,391 passed, 198 skipped, none flaky. The new tests on 8cfbbc6: 4,360 passed, 440 skipped; those of the last change again on 36fa8a4: 1,040 passed, 160 skipped.)
- [x] 5. Open the pull request into `next` (#1777), read its CI run, and archive this change in it.
