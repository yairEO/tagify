# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1792 in the three engines: wrong in Chromium and WebKit, right in Firefox.
- [x] 2. Run 110 sequences on the old and the new code in the three engines. (This found that `noteContent()` is needed too.)
- [x] 3. Write the tests. (Without the clearing of `edited` the three tests "#1792 ..." fail. Without `noteContent()`, "... only the text that a program inserts next" fails in Chromium and Firefox. Without the check for an empty input, "redo still gives back undone text ..." fails. The last two passed before the fix: they guard what worked.)
- [x] 4. Fix `input.set()`, and correct `tagify-internals`.
- [x] 5. Review with `/code-review`, `tagify-review` and `ponytail-review`, on 241e7fb. (`/code-review` found nothing. An agent did the other two, and found no fault in `src/`: wrong sentences in design.md, the spec and `tagify-internals`, all corrected, and no test for undo right after the refusal, now added. What it found that was wrong before is in design.md.)
- [x] 6. The five new tests 40 times in the three engines: passed.
- [x] 7. All tests in the three engines, `dist` and `fuzz`, on CI: passed.
