# Tasks

- [x] 1. Reproduce #1817 in the three engines: the "#1817 ..." tests fail before the fix.
- [x] 2. Ask another agent for a blind outline. Compared in `design.md`.
- [x] 3. Turn an array into text in `loadOriginalValues()`. `mix-mode.spec.js` passes in the three engines.
- [x] 4. Describe it in `README.md`.
- [x] 5. Review by another agent, with `tagify-review` and the ponytail review, and `/code-review`: a tag already in the field lost its whitelist data, and an object could be replaced by a whitelist item. The fix was redesigned.
- [x] 6. The same reviews of the second version: `'a[0]'` was cut, and `<MixedTags>` could lose the text between the tags. Both are fixed, with a test (`design.md`, "Rejected").
- [x] 7. The same agent review of the third version: an app that gives `tagify.value` back to `<MixedTags>` still lost the text. Fixed, with a test.
