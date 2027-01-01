# Tasks

- [x] 1. Reproduce #1831 in the three engines: 24 situations, in and outside a shadow root, with and without a late hook.
- [x] 2. Fix `onKeydown()` in `events.js`, and compare it with an outline made from the issue alone.
- [x] 3. Write the tests. Two are red on the code before the fix, in Chromium and WebKit. Each of the others goes red when one part of the fix is taken out.
- [x] 4. First review: `/code-review`, and an agent with `tagify-review` and the ponytail review. Both found that a selection made backwards was judged by its other end, also outside a shadow root. Fixed, with a test that is red on the first version in the three engines. Compared again with the code before the fix: outside a shadow root, the 24 situations of task 1 and 9 more, most with selected text, give the same result.
- [x] 5. Second review, the same three: two of them suspected that in a shadow root in WebKit, Backspace after a paste right before a tag still deleted nothing. It did not. Fixed, with a test that is red without it. The situations of task 4 again: no other result changed.
