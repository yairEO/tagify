# Tasks

Applied on 2026-12-16 by the session that planned it, together with the plan.

## 1. Tests, then the fix

- [x] 1.1 Add the tests of #1566 and see them fail on the unfixed code in Chromium, Firefox and WebKit. (48 failed, 18 passed: the 6 tests that pass in each engine pin what must stay.)
- [x] 1.2 `applySettings`: its own `autoComplete` and `searchKeys` for each instance.
- [x] 1.3 `applySettings`: read the two attributes after `delimiters` is converted.
- [x] 1.4 `getTransitionDuration`, used by `getCSSVars`.
- [x] 1.5 Describe it in `README.md`. (The new tests then passed: 66.)

## 2. Records

- [x] 2.1 Add the row to "Fixed since" of `decisions.md`, and correct the sentence on `autoComplete` in the skill `tagify-internals`.

## 3. Against everything

- [x] 3.1 A review of the diff by an agent that did not write it. (It found nothing serious. Fixed: an explicit `delimiters: undefined` split at commas, the README row of `--tag-hide-transition` was wrong about delays, and one assertion could not fail. `design.md`, "Left out", has the fourth.)
- [x] 3.2 `pnpm run test:fix "#1566"`: the new tests 20 times, then the whole suite, in the three engines and against the bundle. (1,920 passed, then 4,619 passed and 85 skipped, without retries.)
- [x] 3.3 More tests, after the maintainer asked whether they cover enough: how long a removed tag really stays, an attribute together with its setting, the short form of `autoComplete`, an integrated field, and a field that is not in the page. (840 passed: 10 times in the three engines. A tag removed at once, and a temporary element left behind, each make them fail.)
