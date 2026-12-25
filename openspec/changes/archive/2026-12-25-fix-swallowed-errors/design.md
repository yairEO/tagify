# Design

## Cause

In `removeTags()`, `.then(remove).catch(reason => {})` catches what the hook rejects with and what `remove` throws. In `trigger()`, `dispatchEvent(e)` is outside the `try` that makes `e`.

## Decision

`.then(remove, () => {})` and `e && target.dispatchEvent(e)`, as #1563 proposes.

Rejected:

- **Logging the error in the catch**: the promise would still resolve, so a caller could not tell.
- **Undoing a removal that failed halfway**: the hook agreed to the removal, and an undo could fail as well. The removal is finished instead (below).
- **`data?.event` in `trigger()`**: other causes of a failed event would keep the second error.

## Improvements after the first review (2026-12-25)

- **A failed step no longer stops the removal.** An error of `originalInputValueFormat` left the tags on screen, but not in `tagify.value`. Each step now runs, `remove` fires for each tag that left the screen, the first error rejects the promise, and the others are logged. The field keeps its old text when it was the write of the field that failed, until the next update.
- **A hook that fails is told from one that cancels** by what it rejects with: an `Error` is logged. The tags stay in both cases, since the hook did not agree. A program that cancels with `reject(new Error(…))` now sees a warning. The maintainer chose this on 2026-12-25, over rejecting the promise and over staying silent.
- **A tag that is being edited is removed like any other.** Chromium fires `blur` inside `removeChild()`, whose handler replaced the tag, and `removeChild()` threw. The error was swallowed, and the tag stayed on screen. `removeNode()` now leaves edit mode first, as `replaceTag()` does.
- **`removeTags()` returns a native promise**, since the promise of a library, which the hook may return, may lack `finally()`. The value of the hook itself is not wrapped: a hook that returns `false` would then agree to the removal, where it throws today.
- **The promise does not wait for the hide transition.** It could then reject with an error of the later step too, but each program that awaits it would go on later than today. That error was never swallowed: it is thrown in a timer.

## Review (2026-12-25)

An agent that did not write the change applied the checks of `tagify-review`.

- The test of `trigger()` read the printed warning, which may lack the message in Firefox. It now reads the error in the page.
- The callers that focus the input after the removal (`src/parts/events.js`, select mode) do so with `finally()`: the value is gone also after an error, and the focus would fall to the page.
- `trigger()` without data still fires nothing, and now only warns. With `TAGIFY_DEBUG` set to `false` it is silent.
- Predates the change, not fixed here: `removeTags()` sets `__removed` before the hook answers and does not clear it when the hook rejects, so in mix mode the next `update()` may leave the kept tag out of the field (seen in Chromium).

## Not verified

- With the hide transition, the tag element is removed from a timer. An error there was never caught, and does not reject the promise (by reading; the README says so).

## Open Questions

None.
