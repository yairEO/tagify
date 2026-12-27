# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix it, and add the tests "#1700 …" to `tests/edit-tags.spec.js` and `tests/select-mode.spec.js`. (Taking out each part of the fix makes a test fail. The tests "… is left as it was when no text was changed …", "… with the default `tagTextProp` …", "… that the template shows in the empty tag …" with `value` and "… stays when its `value` is 0 …" guard the fix itself: the faults they are about came with its first version.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (First round: `extend()` had broken the copy the text was read from, so a `<div>` template threw; a refusal reordered the field; `tagify.value` got an `undefined`; a `value` of 0 was lost; the empty tag ignored the whitelist. Second round: the wrong whitelist item for a text that is also a `value`, and text typed in select mode before the edit starts. All fixed, each with a test. Third round, on the code as it is now, `tagify-review` with the questions of `ponytail-review`: nothing new to fix. Three older bugs became #1707, #1708 and #1709.)
- [x] 4. Run all tests on CI. (Green: 6,906 passed, 151 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1706), read its CI run, and archive this change in it.
