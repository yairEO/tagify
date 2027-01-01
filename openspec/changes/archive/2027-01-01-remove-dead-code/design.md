# Design

## Why each part can go

Each was traced to the commit that added it or made it dead.

| Code | Came from | Why it is dead |
|---|---|---|
| `lastInputValue`, `decode()` | 9347191b (#384) and cdbc035b compared the input before and after Backspace | 4224eb90 (2022) took the #384 fix back, and 554f1c36 (2024, #1366) removed the rest of that code. The value is read nowhere. `decode()` has no other caller, and is not in `Tagify.prototype.helpers` |
| `fixFirefoxLastTagNoCaret()` | cb61e875 (#453) and da20d2a5, for a caret that Firefox did not show after a last tag | begins with a bare `return` since 3b026ae3 (2020), so its removal cannot bring that bug back |
| `removeEventListener('resize', this.dropdown.position)` | 71d02e85 (2018) | that commit already added another function as the listener, a bound copy, today `listeners.dropdown.position`. `events.binding(false)`, the next line, removes that one |
| the first `filterListItems('')` in `selectAll()` | 45b902c8 (2022) | the second call computes the same list and writes the same `state.dropdown.suggestions` |

`isTagBlacklisted()` is read only as a condition, in `validateTag()`.

## Left alone

- The event-binding code (`listeners.main`, `bindOriginaInputListener()`) and a `Set` in `filterListItems()`: later, they can change behaviour.
- `!actionUp` in the Enter case of the list's `onKeyDown()`. What the issue says still holds: `actionUp` is assigned in the arrow-key case only, in another call of the same callback, so the condition is always true.
- Comments that say why a condition is absent (`// issue #333`), that describe an unfinished part (`removeTags()`) or a warning (`nodeAtCaret.parentNode.normalize()`), commented-out code at the end of a line of live code, and that in other files.

## Checked

`src/` before and after was printed by terser without comments and compared: nothing but the parts above differs.

## Recorded, not coded

- A `sortby` function that gives another order on each call, such as one that reverses an array it keeps, gives `selectAll()` another order than before, since it runs once.

## Not verified

- Firefox and Safari on a real desktop. The tests run in Playwright's builds.

## Open Questions

None.
