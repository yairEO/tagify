# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1677 in the three engines, and compare the old and the new code in the situations that `design.md` lists.
- [x] 2. Add the tests "#1677 …" to `tests/edit-tags.spec.js`, and see each one fail without the part of the fix that it is about.
- [x] 3. Fix `onEditTagBlur` and `onEditTagDone`, and describe it in `tagify-internals`.
- [x] 4. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what holds. (Five rounds, the last on the final code. They found, among others: the same fault in mix mode with the default settings, Select All after a right-click, a button that inserts a tag, and a tag at the start of a line. What was left is in `design.md`. After the last round only a comment changed. The ponytail review ran as such in the first three rounds; the last covered its questions on lines and comments.)
- [x] 5. Run all tests in the three engines and against the build, on CI. (7,002 passed, 151 skipped, none flaky. The new tests also ran 40 times in the three engines: 2,880 passed.)
- [x] 6. Open the pull request into `next` (#1705), read its CI run, and archive this change in it.
