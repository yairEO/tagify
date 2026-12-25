# Design

## Cause

In `removeTags()`, `.then(remove).catch(reason => {})` catches what the hook rejects with and what `remove` throws. In `trigger()`, `dispatchEvent(e)` is outside the `try` that makes `e`.

## Decision

`.then(remove, () => {})` and `e && target.dispatchEvent(e)`, as #1563 proposes.

Rejected:

- **Logging the error in the catch**: the promise would still resolve, so a caller could not tell.
- **Undoing a removal that failed halfway**: the issue asks that the error is seen. The data and the tags on screen can still disagree after one.
- **`data?.event` in `trigger()`**: other causes of a failed event would keep the second error.

## Review (2026-12-25)

An agent that did not write the change applied the checks of `tagify-review`.

- The test of `trigger()` read the printed warning, which may lack the message in Firefox. It now reads the error in the page.
- The callers that focus the input after the removal (`src/parts/events.js`, select mode) no longer do so when the removal throws. Accepted: the tag was not removed cleanly.
- `trigger()` without data still fires nothing, and now only warns. With `TAGIFY_DEBUG` set to `false` it is silent.
- Predates the change, not fixed here: `removeTags()` sets `__removed` before the hook answers and does not clear it when the hook rejects, so in mix mode the next `update()` may leave the kept tag out of the field (by reading, not run).

## Not verified

- Firefox and WebKit were not available locally; the CI of the pull request runs them.
- With the hide transition, the tag element is removed from a timer. An error there was never caught, and does not reject the promise.

## Open Questions

None.
