# Design

## Cause

`dropdown.show()` in `src/parts/dropdown.js` put the typed text first with `this.suggestedListItems.unshift({value})`. That changes the array itself, which is the app's own when a listener of `dropdown:noMatch` set it, or when `filterListItems()` returned what `sortby` gave.

## Decision

Make a new array there: `[{value}, ...this.suggestedListItems]`.

Rejected: a copy of what `sortby` returns, in `filterListItems()`. It would not cover the array set in `dropdown:noMatch`.

## Situations

- the array set in `dropdown:noMatch`, and the array returned by `sortby`: a test each
- `sortby` returning `settings.whitelist` itself: the same line, so the typed texts no longer enter the whitelist
- normal and select mode, `enforceWhitelist`, and the edit of a tag: the typed text is not added there, so nothing changes
- with a `sortby` function, `state.dropdown.suggestions` is the same array as `suggestedListItems`, so the typed text was in it too, unlike without one. The header and footer templates get that array: "N more items" counted the typed text. It now holds what the function returned

An app that adds an item to its array while the list is open, and calls `dropdown.fill()`, no longer sees it there in mix mode: the list is not the app's array any more. No README line promised that.

The copy is shallow: the items are the app's own objects, as before.

## Can the tests fail?

Both fail on the code before the fix, because the list shows `xy`, `x`, `default`.

## Review

`/code-review` found nothing. `tagify-review` and the ponytail review, by an agent that did not write the change, found nothing to change in the code or the tests. It corrected this plan: the count in the footer, and that the list is no longer the app's array.

## Not verified

Nothing.

## Open Questions

None.
