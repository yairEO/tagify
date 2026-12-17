---
name: tagify-test-timing
description: Timing in Tagify's Playwright tests - the windows its timers open and the state a test waits for. Use when a test is flaky, or when a test acts right after a tag, a suggestion or the list changed.
---

Tagify does much of its work from timers. Each timer opens a **window**: a stretch in which the page is in a between-state that no user would notice and a test, acting in under a millisecond, lands in. A test waits for the **state** that ends the window, never for time.

## The windows

| Window | Lasts | While it is open | Wait for |
|---|---|---|---|
| Delayed update (`update()`) | `UPDATE_DELAY` after the last change | The original field is already written, but `change` has not fired and the state classes are stale. A burst of changes gives one `change` | `t.expectTags()`, `t.events()`, `t.changes()`: each answers only once **settled** |
| List opening | 0 ms timers: the listeners are bound from one, `dropdown:show` fires from a later one. Outside mix mode and the editing of a tag, a typed character binds them at once | The list is visible and its first item highlighted, but a key or a click is not yet a choice | `t.listReady(n)`: the n-th `dropdown:show` since `mount()` |
| Selection guard `state.actions.selectOption` | 100 ms after Enter or a click on a suggestion | The blur logic is off; an Enter that finds the list closed adds nothing and leaves the typed text (a side effect of the guard, left as it is); the focus leaves the input and comes back from a timer; in mix mode the caret is moved from a timer | Poll the guard to `false`, then act. Mix mode: `caretAfterTag` at the top of `tests/mix-mode.spec.js` |
| List closing `state.dropdown.visible` | Stays truthy 100 ms after `hide()` removed the element; `false` at once if the list was not drawn yet | A focus or ArrowDown does not open the list again. Typing does, and that list works | Poll `state.dropdown.visible` to `false`; the element being gone proves nothing |
| Refused tag | 1000 ms, then it is removed (with `keepInvalidTags` it stays) | The tag element is in the DOM with the not-allowed class, and is in no value | `t.invalidTags` while it shows; `t.watchTags()` to prove it appeared at all |
| Original field observer | An interval of 500 to 600 ms | A value written to the original field from outside is not loaded yet | `t.expectTags()`, which polls long enough |
| Creation | `UPDATE_DELAY` after `new Tagify()` | A change fires no `change` event | Nothing: `mount()` waits. A test about that moment acts inside `init` |

The durations are in `src/` (`UPDATE_DELAY` in `src/parts/constants.js`, the rest as literals beside their `setTimeout`); `tagify-internals` says what each guard is for.

## Reading a state that moves

- **Poll toward a state that stays.** An event count that reached n, a guard that turned `false`: these stay true once true. A poll for "the focus is in the field" can catch the focus on its way through: a test with a mark then "passes unexpectedly" now and then. For where something ends up, wait for the window to close and read once: `t.settled(tagify => …)`.
- **Absence is proven only once settled.** `t.events()` answers after the delayed update, so an event missing from it did not fire. An absence asserted earlier proves only that the test was fast.
- **A fixed sleep proves that nothing happens, and `t.settled()` is that sleep.** Every other wait names a state.

## When the time between two actions is the subject

Some behaviour depends on how long ago the last key was (what Tab does after typing, for one). Make that time exact: `page.clock.install()` before `mount()`, then `t.pauseClock()` and `page.clock.runFor(ms)` between the actions.

While the clock is paused no timer fires, so `t.events()`, `t.changes()` and `t.settled()` never answer: read with `t.run(tagify => tagify.testEvents)`, or call `t.resumeClock()` first.

## Diagnosing a flaky test

1. **Measure it.** `pnpm exec playwright test <file> -g "<title>" --project=<engine> --repeat-each=40 --retries=0`. Done when the failure rate is a number. Forty passes leave two causes:
   - The test before it. Each repeat gets a worker, and so a page, of its own, so this command never shows what another test left in the shared page. Run the whole suite in random order, one engine per command: `pnpm exec playwright test --project=<engine> --shuffle <seed> --retries=0`, and replay a failure with its seed. With several engines in one command, nearly every test starts a browser (34 minutes instead of 6).
   - A difference between machines: go to `tagify-browser-differences`.
2. **Name the window.** Take the action just before the failing assertion and find, in the table, the window it ran in. Done when you can say which timer had not fired yet. A cause outside the table is a new window: read the `setTimeout` calls around the code path, and add the row here.
3. **Wait for the state that ends it**, with the helper of the table, or the helper at the top of that spec file if it has one.
4. **Prove it.** The command of step 1 in the three engines: 40 of 40, three times. Done at 120 passes.

CI's Linux machines run timers later than a desktop does, and Firefox runs them later than the other engines: an action that "always works" locally with no wait is a window that CI will find.
