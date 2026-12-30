# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1628 on `next` at 7eb7e873 in normal, mix and select mode and with `tagTextProp`, in Chromium, with a hook that rejects, answers late, or throws, and with the tag edited again while the hook waits.
- [x] 2. Ask the maintainer what a kept tag shows, and when its text comes back. (2026-12-30: its old text, before the hook is asked.)
- [x] 3. Fix it, add and change the tests "#1628 ...", and correct the README and `tagify-internals`. Two tests expected the old behaviour: the emptied tag left out of the mix-mode field, and `remove` without a text.
- [x] 4. See the tests fail without the fix. (2026-12-30, Chromium: 6 of 6.)
- [x] 5. Compare with a blind outline by an agent that did not see the fix. (2026-12-30: the same line.)
- [x] 6. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2026-12-30. All three found: after Enter on an emptied tag the field went on counting as focused. Fixed, with tests. A lost click on the × of the next tag, suspected, is no change: it was lost before too.)
- [x] 7. Review the code with the focus state added, and run the new tests 40 times in the three engines. (2026-12-30. The review: in mix mode a click on the padding left the input without the focus. The runs: two tests of the focus state failed in WebKit because of how they were written. The focus code was replaced by a call of `onFocusBlur()`, and the tests corrected.)
- [x] 8. See the tests fail without each part of the fix. (2026-12-30, Chromium: without the call of `onFocusBlur()` 4 fail, without either exception for a new tag 1, without that for a late hook 1.)
- [x] 9. Review the code with the call of `onFocusBlur()`. (2026-12-30. Found: when a slow `suggestionClick` hook refused, that call made a tag of the text that the user was typing in the input meanwhile. Fixed, with a test.)
- [x] 10. Review the final code. (2026-12-30. No finding in `src/`; three sentences of the plan, the spec and `tagify-internals` corrected.) Run the new tests 40 times in the three engines: 1,440 passed.
