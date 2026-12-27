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
- with `sortby`, `state.dropdown.suggestions` is the same array as `suggestedListItems`. The typed text was therefore in it, unlike without `sortby`. `dropdown.selectAll()` and the count of the default footer read it. It now holds the whitelist items only, in both cases

The copy is shallow: the items are the app's own objects, as before.

## Can the tests fail?

Both fail on the code before the fix, because the list shows `xy`, `x`, `default`.
