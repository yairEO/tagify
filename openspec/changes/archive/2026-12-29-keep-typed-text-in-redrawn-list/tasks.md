# Tasks

- [x] 1. Reproduce #1800 in the three engines.
- [x] 2. First version, in `refilter()`: reviewed twice and green on CI (`24fa77c`). The maintainer asked for something smaller.
- [x] 3. Second version, `show()` in `removeTags()`: a review by an agent found that a later `addTags()` could lose its tag. Dropped.
- [x] 4. Third version, a condition in `removeTags()`. The three "#1800" tests fail without it, and pass with it in the three engines.
- [x] 5. Describe it in `README.md` and `.agents/skills/tagify-internals/MIX-MODE.md`.
- [x] 6. Review of the third version by another agent, with `tagify-review` and the ponytail review: it also skipped `refilter()` with the list closed, so `dropdown:updated` was missing there. Fixed, with a test, and four sentences in these files corrected.
- [x] 7. `/code-review` of the final code: three cases, all recorded in `design.md`, none coded.
- [x] 8. All tests on CI (`5e7b9d8`), and the five new tests 40 times in the three engines: passed.
