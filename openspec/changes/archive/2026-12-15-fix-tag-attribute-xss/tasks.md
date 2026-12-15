# Tasks

Applied on 2026-12-15 by the session that planned it, together with the plan.

## 1. Tests, then the fix

- [x] 1.1 Add the tests of #1567 to `tests/templates.spec.js` and see them fail in Chromium, Firefox and WebKit on the unfixed code.
- [x] 1.2 `getCustomAttributes`: leave out unsafe names and escape every value.
- [x] 1.3 `createTagElem`: escape `class`, and the data of a refused tag.
- [x] 1.4 `createListHTML`: escape the `class`, and the text in every case.
- [x] 1.5 Describe it in `README.md`, in the section on overriding the `tag` template.

## 2. Against everything

- [x] 2.1 The whole suite in the three engines. (3,227 passed, 68 skipped, 8 failed: neighbouring Firefox tests of `tests/dropdown.spec.js` that timed out together, in a run that took 1.3 hours. That file then passed in Firefox 3 times over, 429 passed.)
- [x] 2.2 `pnpm run test:dist`, then restore what it rebuilt. (1,084 passed, 17 skipped.)
- [x] 2.3 The new tests, 20 times in each engine and in `dist`. (1,200 passed.)
- [x] 2.4 `check-scenarios.mjs`, also with `deferred`.

## 3. Records

- [x] 3.1 Add the row to "Fixed since" of `decisions.md`.
