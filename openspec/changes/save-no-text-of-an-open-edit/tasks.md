# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix it, and add the tests "#1675 …" to `tests/edit-tags.spec.js`. (Taking out each part of the fix makes a test fail. The tests "… `replaceTag()` without data …" and "… a saved tag with the class …" pass on the old code: they guard the fix itself. 10 runs of each test passed in the three engines.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (They found that a tag kept its old text after `replaceTag()`, that `removeTags(text)` no longer found a tag, and that a saved tag with the class of an edited one threw. Each is fixed with a test, and `tagify-review` ran again after each round.)
- [ ] 4. Run all tests on CI.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
