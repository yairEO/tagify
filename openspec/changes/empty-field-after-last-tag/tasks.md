# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce the issue in the three engines, and find the cause.
- [x] 2. Fix the code, and add the tests to `tests/mix-mode.spec.js`. (Each condition of the fix, taken out, makes a test fail.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (All three of the first version: with a late answer a readonly tag was lost, `change` did not fire, a tag being edited stayed, `remove` fired for a corrected tag, and the placeholder stayed hidden after a tag that was added. `/code-review` and `tagify-review` of commit dafc73e: a late answer deleted unselected bold text, and with a late `beforeKeyDown` hook Backspace did not follow the `backspace` setting. All three of commit fd6bf29: a deletion without a key could be swallowed, and no test had a line break. `/code-review` of commit 8cfbbc6: a deletion without a key could still be swallowed. Each fixed, with a test. What was not fixed is in `design.md`.)
- [ ] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
