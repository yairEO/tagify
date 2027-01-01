# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1842 on `next` at c4465645, with the tests "#1842 ...": red for the reason they name. (2027-01-01, Chromium.)
- [x] 2. Compare with a blind outline. (2027-01-01, see `design.md`.)
- [x] 3. Fix it, and correct `MIX-MODE.md`.
- [x] 4. Compare the old and the new code side by side in the three engines: typing, a cut, `addTags()` and select-all over the first tag, with undo and redo, `maxTags: 2`, a late `beforeRemoveTag` hook, and an edit of the first tag ended in three ways. (2027-01-01. Found: undo fired a second `remove`, for the tag that is refused again; fixed.)
- [x] 5. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2027-01-01, on the first version. Found: with two kept duplicates undo refused the wrong one; a changed whitelist made an undo refuse an allowed tag; `aria-invalid` was missing after an undo; typing a refused text counted as a deletion. The undo part was written anew, and each has a test, but for the whitelist, which is not read any more.)
- [x] 6. Review the new version, by another agent. (2027-01-01. Found: the note outlived the undo, so a later deletion refused an allowed tag; and an edit that changed nothing lost the note. Both fixed, with a test. The same agent then reviewed these fixes, and found that a tag which the app gave another `value` before the undo was refused too: fixed, with a test.)
- [x] 7. See the tests fail without each part of the fix. (2027-01-01, Chromium.)
- [x] 8. Take out the part for undo, as the maintainer chose, with its six tests. (2027-01-01.)
