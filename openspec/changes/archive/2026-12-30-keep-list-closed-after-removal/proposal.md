# Proposal

## Why

With `dropdown.enabled: 0`, a click on a tag's × removes the tag and then opens the suggestions list. The list covers what is below the field, and the user who only wanted to remove a tag has to close it again (#1833, reported by a user).

## What Changes

- The focus that Tagify gives the input after a tag was removed with its ×, or with a key on a focused tag or × or in the text of a select-mode value, no longer opens the list. In normal and in select mode.
- In normal mode, a list that was open before the removal stays open after a click on a ×, as before.
- A click or typing in the input opens the list, as before, also right after the removal.

It works when the tests "#1833 ..." in `tests/focus.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

`dropdown:show` no longer fires after such a removal. Line for the release notes: "With `dropdown.enabled: 0`, removing a tag with its × or with a key no longer opens the suggestions list; the input still gets the focus."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: a new requirement, for the list after a removal.

## Impact

- **Source**: `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `focusInputOnRemove`.
- **Issues**: resolves #1833.
