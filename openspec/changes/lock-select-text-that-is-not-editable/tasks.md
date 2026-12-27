# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1711 ..." and "#1717 ...", and see them fail without the fix. (2026-12-27, in three engines. The test of the list guards what worked before: it fails when the text has no `tabindex`. Ctrl+B makes no bold text in Playwright's Firefox, so there that test passes without the fix.)
- [x] 2. Fix the template, `editTag()`, `setContentEditable()`, `onWindowKeyDown()` and the CSS selector, and correct `tagify-internals`. (Each part was taken out in turn: a test went red for each, but not for the CSS selector, which only sets the mouse cursor.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27. The first round of each, over the whole change, found that the browser scrolls with the keys the text no longer takes, that `contentEditable` throws where `plaintext-only` is unknown, and a missing test of a field that gets locked: all fixed. A second round of `tagify-review` and `ponytail-review`, again over the whole change, found Home and End missing among those keys: added with their test. A third, with `/code-review` over the whole change, found that an `<input>` as the text of a custom template would lose those keys: the condition now asks for the attribute that the template writes.)
- [ ] 4. Run all tests in the three engines and against the build, on CI.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
