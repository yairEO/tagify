# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1833 on `next` at 2f968a71, and add the tests "#1833 ...".
- [x] 2. Fix it, and correct the README and `tagify-internals`.
- [x] 3. Compare with a blind outline, and review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2026-12-30. Found: with the list open, a click on the input right after the × closed it; fixed, with a test. The README sentence held only for `dropdown.enabled: 0`, `tagify-internals` said that `hasFocus` is a time or `false`, and the proposal did not name the keys in the text of a select-mode value: corrected.)
- [x] 4. See the tests fail without the fix, and without each part of it, in the three engines. (2026-12-30: without the fix 5 of 5 fail; without the `true` in `hasFocus` 4 of 5; without the check for an open list the sixth.)
- [x] 5. Compare 11 situations before and after the fix in the three engines: a slow, a refusing and no `beforeRemoveTag` hook, no hide transition, mix mode, `focusInputOnRemove: false`, Tab from a ×, typing after the removal. (2026-12-30: only the list after a removal differs.)
- [x] 6. Review the final code again, by an agent that did not write it. (2026-12-30. Found: a click on the input 100 to 500 ms after a key removed a tag while the list was open did nothing; fixed, with two tests. The keys in the text of a select-mode value had no test and were not in the spec; `design.md` named a wrong version of Tagify: corrected.)
