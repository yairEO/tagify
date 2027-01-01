# Tasks

- [x] 1. Add the "#1814" tests to `tests/keyboard.spec.js`. On the old code the ones that add the text fail; the three in which the key leaves the field pass there too, and guard against a fix that is too wide.
- [x] 2. The fix in `onKeydown`, as in `design.md`.
- [x] 3. Ask the maintainer about decision 4: the focus stays. Correct `decisions.md`, its test, and `README.md`.
- [x] 4. A blind outline by another agent: the same design.
- [x] 5. Take out each condition in turn: a test goes red for each.
- [x] 6. Reviews of the first version: `/code-review`, and another agent with `tagify-review` and the ponytail review. Both found the two tags of a slow `suggestionClick` hook, now fixed. The rest is under "Recorded, not coded".
- [x] 7. The same reviews of the second version, by another agent: closing the list before the tag was added let a `dropdown:hide` listener add the text twice. Closing it after the tag was the next try.
- [x] 8. Another round on that: an `add` listener still added the text twice, which was new in the open list and older with a closed one (#1853). The input is now emptied first, which covers both, with tests.
- [x] 9. The same reviews of that version: Enter in an empty field, with a late `beforeKeyDown` hook, deleted what was typed meanwhile. The input is now emptied only when there is text to add, with a test.
