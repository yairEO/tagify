# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1763 on `next` at 42747e3, and add the tests "#1763 ...". See the ones about another field fail without the fix. (2026-12-28, Chromium: all 5 of the first version fail. Each condition of the final fix was also taken out in turn: a test went red for each.)
- [x] 2. Fix it, and correct `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-28, four rounds. The first: an editor in an iframe, a button written as `<input>`, two fields cleared in a row, a dialog hidden with `visibility`, a condition without a use, the README. The second: a field with `userInput: false`, the field's own `<label>`. The third: an option name that older browsers know. The fourth: only wording. All fixed, and what can be tested has a test. The rest is under "Recorded, not coded".)
- [x] 4. Run all tests in the three engines and against the build, and the new tests 40 times in each engine. (2026-12-28, on CI after the rebase over #1757: 8,180 passed, none flaky. Repeats: 40 of 40 in each engine.)
- [x] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
