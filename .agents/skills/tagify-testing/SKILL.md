---
name: tagify-testing
description: Playwright tests of Tagify (`tests/*.spec.js`). Use when writing a test, changing or renaming one, marking a known defect, or choosing which test run proves a change.
---

The environment documents itself; read it there:

- `tests/support/fixtures.js`: `mount()` and the driver `t` it returns. Every helper is explained in its comments: read the file completely before the first test.
- `playwright.config.js`: the projects. `package.json`: the `test*` scripts that choose between them.
- `tests/react.spec.js`: the React wrapper has its own `mountReact()`, at the top of that file, and its page in `tests/support/react/`.
- `tests/<area>.spec.js`: the tests already there are the examples to follow, and its top holds the area's local helpers.

Neighbouring subjects: timers, waits, the paused clock and flaky tests are `tagify-test-timing`; behaviour that differs per engine or OS is `tagify-browser-differences`; fixing a defect and removing its mark is `tagify-fix-known-defect`; how `src/` works is `tagify-internals`; CI and pull requests are `tagify-ci-and-prs`.

## Writing a test

1. **Find the intended behaviour.** A test asserts what Tagify should do. The source of intent is `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, which overrides `README.md` where they disagree; otherwise the README and the issue. When neither settles it, ask the maintainer and wait for the answer. For an issue, test the situation it describes, not only the line it blames: #1565 blamed a missing `bottom`, and with that fixed, a list shown while another field had the focus still opened next to that field. Done when every assertion you plan can cite a decision number, a README line or an issue, and every situation the issue describes has an assertion.
2. **Look for the test that already exists.** Search the area's spec file for the issue number (`#1482`) and for the behaviour. Same setup: extend that test. Other setup: write a separate one. Done when you have chosen one of the two.
3. **Write it** by the rules below.
4. **Prove it.** Done when all of these hold:
   - `pnpm exec playwright test tests/<area>.spec.js --project=chromium --project=firefox --project=webkit` exits 0;
   - the summary counts every test as passed: a marked test that fails as expected is listed with the failure sign (`x` or `✘`) and still counts as passed;
   - `pnpm run check:tests` exits 0;
   - every new test of something that works has been seen **red**: on the code before the fix, or with a bug put into `src/` on purpose and taken out again. The title claims only what went red: a test titled "a removed tag stays for 500 ms" read the number, and would have passed with the tag gone at once (#1587). A test that asserts nothing happened (no event, no change, the same tags) also shows that its action reached Tagify: a `keydown` among `t.events()`, the focus inside the field, or another effect of the same action. Keys pressed after an edit was confirmed with Enter went to the page, and the test of their undo passed whatever Tagify did (#1602).

## Known defects: the mark

When the intended behaviour is not what Tagify does today, the test still asserts the intended behaviour, in full, and starts with a **mark**:

```js
test('#422 #335 Backspace directly after a tag removes it and fires "remove" once', async ({ mount, page }) => {
    test.fail(true, 'the tag is removed and the field updated, but no `remove` fires')
```

- The sentence says what happens today, concretely enough that whoever fixes it recognises the symptom.
- A defect of one engine or OS makes the condition say so: `test.fail(browserName == 'firefox', …)`, with `browserName` among the test's parameters; `process.platform == 'win32'` likewise.
- In a table of cases, the failing rows carry the reason and the test starts with `test.fail(!!defect, defect)` (`tests/add-tags.spec.js`, `#208`).
- When the defect is fixed the test passes, Playwright reports it as "expected to fail, but passed", and the run fails. That is the signal to remove the mark (`tagify-fix-known-defect`).
- A defect that throws is a mark too: the `page` fixture fails any test that leaves an uncaught page error, whatever it asserts.
- A defect that shows only in some runs cannot be marked: the mark fails the run whenever the defect does not show. Its test keeps its full assertions and is skipped in the engine where the defect shows, with a reason that names the decision recording it (decision 56, `UNDO_IN_WEBKIT` in `tests/mix-mode.spec.js`).

`test.skip` is for a test that cannot run at all in a project: source-module unit tests under `dist` (`tests/helpers.spec.js`), Backspace outside an editable element in WebKit, which navigates the page away (`tests/readonly.spec.js`). Hard guardrail: a test that comes out differently from the intended behaviour keeps its full assertions and gets a mark; it is never skipped (except a defect that shows only in some runs, above), `fixme`d or weakened to make a run pass, and a test-writing change leaves `src/` untouched.

Decided, so not a defect: a refused tag is shown for a moment, so it fires `add` as well as `invalid`, in the order `invalid`, `add` (decision 55).

## Rules of the suite

- Import `test`, `expect` and `sel` from `./support/fixtures`.
- Give settings to the constructor inside `init`: `mount('<input>', (el, maxTags) => new Tagify(el, { maxTags }), 3)`. `init` and `t.run()` execute in the page and see no variable of the test: pass values through `arg`. An event that the creation leaves for later, such as the debounced `change`, is recorded through the `callbacks` setting inside `init` (`tests/events.spec.js`). An event fired while the initial value loads reaches no listener, because `callbacks` are bound after the load: a test cannot expect one.
- Keys go to Tagify's input with `t.type()` and `t.press()`. While a tag is being edited the focus is elsewhere: use `page.keyboard`. Mix-mode tests place the caret with `t.caret()` and then type with `page.keyboard` throughout.
- `t.expectTags(...)` is the one assertion for "these are the tags": it checks the tag elements, `tagify.value` and the original field together. A refused tag still shown is asserted with `t.invalidTags`. In mix mode the field is not JSON: assert it with `expect(t.original).toHaveValue(…)`.
- `t.events(...types)` and `t.changes()` answer once settled, so an empty answer means the event did not fire. The events are serialized copies (`data` is the clean tag data): compare with `toEqual`.
- The tests of a worker share one page, emptied between them (the fixture `page`). A test that calls something a navigation does not undo, such as `page.route()` or `page.clock.install()`, gets its page closed afterwards: `keepsState()` in `fixtures.js` lists those calls. A call of that kind that is not in the list is added to it.
- Wait for a state, never for a time. Reuse the wait the spec file already has (`listShown`, `listClosed`, `caretAfterTag` in mix mode, `listListens` in select mode, `isFocusInside` in readonly) or the driver's (`t.listReady()`). A helper two spec files need goes into the driver class in `fixtures.js`.
- The browser makes the sizes a test depends on. For zoom or rounding, zoom the page (`<style>html{ zoom:1.1 }</style>` in the HTML of `mount()`) and try several heights. Sizes set by hand prove only the formula: with them a tolerance of 1 pixel passed, and the browser was off by up to 2.2 (#1565).
- The same behaviour for several inputs is one loop over a table of cases, introduced by a comment `// each row: …`.
- A fuzz test lives in `tests/fuzz.spec.js`, carries `{ tag: '@fuzz' }`, and checks the tags against a model after every action. Only `pnpm run test:fuzz` runs it, and never retries it.

## Titles

A title states the behaviour in the present tense, without "should". It starts with the number of every GitHub issue it covers: `#1482 #1366 Backspace on a new line …`, so `pnpm exec playwright test -g "#1482"` finds it. A test of a README recipe starts with `README:` or `FAQ:` and the heading.

The suite was written from rows that `openspec/changes/archive/2026-12-05-overhaul-test-suite/written/<area>.md` maps to titles, and `check-scenarios.mjs` in that folder finds each test by that title. Before renaming a test, search `written/` for its old title and update the line that quotes it. Done when `pnpm run check:tests` exits 0.

## Choosing the run

Run the smallest command that proves the change: only the spec files that can notice it. CI runs everything on the push (durations on the maintainer's machine):

| Command | Proves | Time |
|---|---|---|
| `pnpm exec playwright test tests/<area>.spec.js` | one file, Chromium | seconds |
| the same with `--project=chromium --project=firefox --project=webkit` | one file, three engines | about 40 s for `paste.spec.js` |
| `tests/react.spec.js` in the three engines | any change that is only in `src/react.tagify.js`, a fix included: no other test loads it | about 40 s |
| `pnpm test` | the suite, Chromium, `src/` | about 1.3 min |
| `pnpm run test:browsers` | the suite, three engines | about 5.5 min |
| `pnpm run test:dist` | the built bundle and the example pages | about 1.5 min |
| `pnpm run test:types` | the type declarations (`src/*.d.ts`): `tests/types/` compiles against them, and each line under `@ts-expect-error` is refused | seconds |
| `pnpm run test:fix "<title>" …` | a fix in `src/tagify.js` or `src/parts/`, which every test loads: the tests of those titles 10 times, then everything above, and it restores the built files. A run that was cut off resumes with `--from=repeat` or `--from=all`; its first line names the commit, so an old output file shows itself | about 6 min, plus the repeats |

One run at a time per machine: two at once overload the browsers, and the failures they cause look like regressions. `pnpm run test:dist` runs the build, which rewrites tracked files: afterwards restore them with `git restore dist index.html docs/examples/dist`. A run failed only if its summary says `failed`.
