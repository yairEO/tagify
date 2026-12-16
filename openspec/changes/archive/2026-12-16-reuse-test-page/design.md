# Design

## Decisions

1. **The page knows by itself whether it can be handed on.** `keepsState()` wraps the calls whose effect a navigation does not undo (a route, the fake clock, the size of the window, a held mouse button or key, and others). After one of them the page is closed at the end of the test. So is the page of a test that failed, as expected or not, or that left an uncaught error. A list of test names was rejected: nobody would keep it up to date.
2. **Every other page is emptied**: the `console` and `dialog` listeners, the place of the mouse, `localStorage` and `sessionStorage`, and then a navigation to `about:blank`, which ends the timers of the test.
3. **A test with another `userAgent` gets a new page**, since that is set when the page is opened. It is the only such option that a test sets today.
4. **The second Enter of the keyboard test comes while the clock is paused.** The guard `state.actions.selectOption` stays on for 100 ms after a suggestion was chosen, and an Enter that finds the list closed in that time adds nothing. The test met that window in 4 of 960 runs with a page of its own, and in 98 of 960 with a shared one. To wait for the guard was rejected: the second Enter would then mostly miss the moment the test is about. With Enter always prevented in `onKeydown` (the mistake the test is there for) it loses the second tag in the three engines.
5. **The guard stays as it is.** It dates from 2019 (`a31fc26`) and was set to 100 ms on purpose (`34e81db`). That it also drops a second Enter takes a whole word typed within 100 ms, and the text stays in the field.
6. **A page that is not emptied within 5 s is given up.** In one of about 7,000 WebKit tests, emptying the page hung until the 30 s timeout of the test. It did not come back in 3,542 tries of the same steps, so the cause is not known.

## Rejected

- **Joining the modules of `src/` into one script in memory.** On top of the shared page it saved about 2 % in a stress run.
- **A shorter `expect` timeout**, for the 11 marks that wait 5 s each: a slow CI machine would fail tests that pass.

## Not verified

- A future test may change the page with a call that `keepsState()` does not list. The skill `tagify-testing` asks for it to be added.
- `--shuffle` with several projects in one run starts a new browser for most tests, and took 34 minutes. Shuffle one project at a time.

## Open Questions

None.
