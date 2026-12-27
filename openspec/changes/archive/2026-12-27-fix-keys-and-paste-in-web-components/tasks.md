# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1686 …" to `tests/keyboard.spec.js` and "#1679 …" to `tests/mix-mode.spec.js`, and see those about a web component fail without the fix. (10 failed in Chromium and Firefox. Each condition of the fix was also taken out in turn, and each time a test went red for the reason it names. Two tests hold what already worked: ArrowDown on a button in a web component, and the paste in an editable element in no web component. After the last change to the tests, all seven ran 40 times in the three engines: 840 passed.)
- [x] 2. Fix the four handlers, and correct the README and `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (Round 1: no defect in the fix. `tagify-review` found that a tag whose own element is a web component is taken for a focused tag, which is older: #1758. It also found that redo was not tested, now added; `ponytail-review` had a comment reworded. Round 2, on the last commit that changes `src/`: no defect. Recorded, not coded: a component that sends an `input` event of its own is not seen as a field, as before.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (The counts are in the pull request. One test was flaky in Chromium, "#563 custom `classNames` …", which `tagify-ci-and-prs` lists as recurring.)
- [x] 5. Open the pull request into `next` (#1759), read its CI run, and archive this change in it.
