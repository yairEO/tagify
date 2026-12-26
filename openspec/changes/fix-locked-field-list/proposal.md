# Proposal

## Why

The keyboard can still add a tag to a locked field, in every engine (#1645). After `setDisabled(true)`, ArrowDown on a focused tag opens the suggestions list, and Enter adds from it. And a list that is open while a × has the focus stays open when the field gets locked, by `setDisabled(true)` or `setReadonly(true)`, and Enter adds from it too. With the keyboard alone, both need `a11y.focusableTags`. In select mode the first way replaces the value.

## What Changes

- The suggestions list does not open in a field locked by `setDisabled(true)`, as it already did not in a read-only one.
- Locking a field closes its list, and the field no longer counts as focused. Otherwise, after an unlock, ArrowDown and Enter pressed anywhere on the page still added a tag.

It worked when the tests "#1645 …" in `tests/readonly.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None. `tagify.dropdown.show()` now does nothing after `setDisabled(true)`, as in a read-only field and one with the `disabled` attribute. A list that the app opened itself closes when the field is locked, and fires `dropdown:hide`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `readonly-and-disabled`: the suggestions list of a locked field is closed and stays closed.

## Impact

- **Source**: `setReadonly()` in `src/tagify.js` and `dropdown.show()` in `src/parts/dropdown.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `setReadonly`.
- **Issues**: resolves #1645. It solves neither #1634 nor #1636.
