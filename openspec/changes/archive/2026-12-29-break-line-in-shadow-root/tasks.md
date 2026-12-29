# Tasks

- [x] 1. Reproduce #1795 in the three engines: wrong in Chromium and WebKit, right in Firefox.
- [x] 2. Run 18 situations on the old and the new code, in a page and in a shadow root, in the three engines: this found the late hook and the caret after selected text.
- [x] 3. Write the tests, and see them fail on the code before the fix, and with each half of the guard taken out.
- [x] 4. Fix `onKeydown()`.
- [x] 5. Correct `.agents/skills/` where it describes the code before the fix.
- [x] 6. Reviews of the first commit: `/code-review` found nothing. An agent with `tagify-review` and the ponytail review found nothing to fix in `src/` or `tests/`, and one wrong sentence in `design.md`, corrected.
- [x] 7. The four new tests 40 times in the three engines: passed.
- [x] 8. All tests in the three engines, `dist` and `fuzz`, on CI: passed.
