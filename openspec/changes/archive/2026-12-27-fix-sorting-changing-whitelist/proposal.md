# Proposal

## Why

With `duplicates: true` (or `dropdown.includeSelectedTags: true`) and a `dropdown.sortby` function that sorts the list it gets in place, such as `list => list.sort()`, `dropdown.selectAll()` added no tag and emptied `settings.whitelist`, so no suggestion could be shown afterwards (#1701). Opening the list also put the app's whitelist in another order.

The README asks of the function only that it returns an array, so sorting in place is a correct use.

## What Changes

- A `sortby` function gets a copy of the whitelist, never the whitelist itself.
- `dropdown.selectAll()` no longer empties the array that `sortby` returned, or that the app set as `tagify.suggestedListItems`.

It worked when the tests titled `#1701`, and the one after them, pass. No mark is removed: none recorded this.

## Breaking changes

None. An app that read its whitelist back in the order of the open list now finds it in the order it gave.
