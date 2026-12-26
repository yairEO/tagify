# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the three tests "#1633 …" to `tests/keyboard.spec.js`, and see them fail in the three engines without the fix. (All failed in the three. With the focus read after the hook, the second fails; with the edit read after it, the third.)
- [x] 2. Fix the Backspace case of the list's `onKeyDown`. Add the row to "Fixed since" in `decisions.md`, and the trait to `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (Round 1: the last two found that an edit that ends before a late hook answers cost a tag. Fixed, with the third test. Round 2, `/code-review` and `tagify-review` on that code: an edit that starts before the answer was no longer seen, and a Tagify inside a tag ignored Backspace. Both fixed, with a test each. Round 3, the three again: the check for the focus is now `getTagElms()`, shorter, and right for a select field inside a tag too. Round 4, `/code-review` and `tagify-review`: no regression; the exception for the text of a tag now holds in select mode only.)
- [x] 4. Run all tests in the three engines and against the build, on CI.
- [x] 5. Open the pull request into `next` (#1651), read its CI run, and archive this change in it. (CI green, no flaky test: 6,231 passed, 142 skipped.)
