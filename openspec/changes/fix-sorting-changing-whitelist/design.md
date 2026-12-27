# Design

## Cause

Both are in `src/parts/suggestions.js`. With `includeSelectedTags`, and without typed text (or with an empty `dropdown.searchKeys`), `filterListItems()` gave `sortby` the array `settings.whitelist` itself. `sort()` and `reverse()` change that array and return it, so it became `suggestedListItems`. `selectAll()` starts with `suggestedListItems.length = 0`, which emptied the whitelist before it was read.

Without `includeSelectedTags`, or after typing, the function already got a new array.

## Decision

- `filterListItems()` copies the whitelist.
- `selectAll()` no longer empties the current list. That array can be the app's own: `sortby` may return an array the app keeps, and the README lets a listener of `dropdown:noMatch` set `tagify.suggestedListItems`. The line said that it helped `normalizeTags()`, which does not read this list any more.

Rejected:

- Only the deletion in `selectAll()`. The tags would be added, but the whitelist would still be reordered.
- Only the copy. A second `selectAll()` would still add nothing when `sortby` returns an array the app keeps.
- A copy only when there is a `sortby` function. It saves a shallow copy per opened list, and leaves the whitelist itself in `state.dropdown.suggestions`, which the header and footer templates read.

## Situations

- `selectAll()` and an opened list, with a function that sorts in place
- `selectAll()` twice, with a function that returns an array the app keeps
- select mode, which always sets `includeSelectedTags`: the same line of code

The items themselves are not copied: a `sortby` function that changes an item still changes it in the whitelist, as before and as after typing.

## Found, not changed

In mix mode, `dropdown.show()` puts the typed text first in `suggestedListItems` with `unshift()`. When that array is one the app keeps, set by a listener of `dropdown:noMatch` or returned by `sortby`, the typed texts pile up in it. Opened as an issue of its own.

## Can the tests fail?

All 3 fail on the code before the fix. Without the copy the first two fail. With the line in `selectAll()` back, the third fails.

## Review

`/code-review` found nothing. `tagify-review` and the ponytail review, by an agent that did not write the change, found no fault, and that the line in `selectAll()`, first changed to set a new array, could go: deleted. Both reviews ran again on the final code of `src/`, by another agent: nothing to fix.

## Not verified

Nothing.

## Open Questions

None.
