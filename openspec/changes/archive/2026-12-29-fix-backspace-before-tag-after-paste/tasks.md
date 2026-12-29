# Tasks

- [x] 1. Reproduce #1828 on `next` after #1797 and #1809, and write the tests: red in Firefox on the code before the fix, and with `backspace: false` in the three engines.
- [x] 2. Fix `onKeydown()` in `events.js`.
- [x] 3. Compare it with an outline made from the issue alone: about the same size.
- [x] 4. First review: `/code-review`, and an agent with `tagify-review` and the ponytail review. Both found that Backspace in a field inside a tag, or on a focused tag, deleted the text outside. Seen in a browser, fixed, with two tests that go red on the first version.
- [x] 5. The whole of `tests/mix-mode.spec.js` in the three engines: passed.
- [x] 6. Second review, the same three: no fault. One condition did nothing beside the other, and is taken out; the tests "#1828 ..." pass in the three engines after that.
