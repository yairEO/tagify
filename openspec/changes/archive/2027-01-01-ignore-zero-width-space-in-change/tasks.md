# Tasks

Planned and applied by one session, so no applier was used.

- [x] 1. Reproduce in the three engines, and measure three fixes. (2027-01-01: see the table in `design.md`.)
- [x] 2. Ask the maintainer which one. (2027-01-01: `change` ignores the zero-width space.)
- [x] 3. Write the tests and see them red. (2027-01-01: the four new tests in `mix-mode.spec.js` fail without the fix in Chromium, Firefox and WebKit, each with one `change` too many. The new test in `events.spec.js` passes without the fix: it guards normal mode, and fails when the check of the mode is taken out.)
- [x] 4. Compare with a blind outline. (2027-01-01: the same fix, line for line.)
- [x] 5. Review with `tagify-review`, by an agent that did not write the change. (2027-01-01. Nothing in the code. Three sentences of the plan and the skill were corrected.)
- [x] 6. Review with `/code-review` and `ponytail-review`, by an agent that did not write the change. (2027-01-01. Found only the limit that `design.md` records. The scenario "Another text" had no test, now it has.)
