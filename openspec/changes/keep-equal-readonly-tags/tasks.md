# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1779 in the three engines, and compare the ids after each way a tag gets into the field.
- [x] 2. Fix `onMixTagsInput()` and `parseMixTags()`, and add the tests "#1779 ..." to `tests/mix-mode.spec.js`. (On the old code both fail. With the comparison but without the copy, the one with the whitelist fails.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (`/code-review`, of the first version: the copy was made before `transformTag`, which changed what `enforceWhitelist` accepts; it is now made after. `tagify-review` and `ponytail-review`, of the version after that: no defect; the first named the call recorded in `design.md` and two effects now in `proposal.md`. After them only comments changed in `src/`.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (The new tests: 240 passed. CI: the counts are in the pull request.)
- [x] 5. Open the pull request into `next` (#1794), read its CI run, and archive this change in it.
