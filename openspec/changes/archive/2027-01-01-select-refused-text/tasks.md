# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Ask the maintainer where the caret goes after Enter. (2027-01-01: the refused text is selected.)
- [x] 2. Fix it, add the tests "#1843 ...", and correct the README. Four tests expected the joined text after Enter and were changed: three of "#1792" and one of "#1589" in select mode.
- [x] 3. Compare with a blind outline by an agent that did not see the fix. (2027-01-01: it selected inside `addTags()`; see `design.md`.)
- [x] 4. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2027-01-01. All three found text selected that was not refused. The design was replaced by that of the outline.)
- [x] 5. Review the new design with `tagify-review` and `ponytail-review`. (2027-01-01. Found: the caret at the start after an edit when a listener focuses the input, and the selection lost after a switch of windows. Both fixed, with tests. A condition and a test that nothing needed were removed.)
- [x] 6. See the tests fail without the fix, and without each condition of it. (2027-01-01, Chromium.)
- [x] 7. Review the final code with `tagify-review` and `ponytail-review`. (2027-01-01. Found: a switch of windows selected a text that was still being typed. Fixed, with a test.)
- [x] 8. Rebase onto #1849, which changed the same call of Enter and Tab, add a test for Tab in the open list, and review the code again with both skills. (2027-01-01. Found: with #1849 `invalid` fires once when its listener moves the focus, where a test expected twice, and `trim: false` was not respected at the blur. Both corrected.)
- [x] 9. Add tests the maintainer asked about: a shadow root, a refused suggestion in select mode, and `trim: false` after a switch of windows. (2027-01-01. They pass in the three engines, and fail without the fix in Chromium.)
