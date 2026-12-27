# Proposal

## Why

The fix for #1677 (`2026-12-27-keep-focus-after-tag-edit`) leaves the focus with the element the user clicked while editing a tag. In two cases, both in normal mode with `a11y.focusableTags`, that element cannot use it, and the next keys are lost:

- with `keepInvalidTags`, the user clicks a refused duplicate, and the edit makes it valid: the clicked tag is replaced by a valid one, and nothing has the focus;
- with `focusable: false`, the user clicks the padding of the field: `<tags>` keeps the focus, because with that setting it does not hand it on to the input.

## What Changes

- In the first case the valid tag that takes the place of the clicked one gets the focus.
- In the second case the edited tag gets the focus, as before the fix for #1677.

It worked when the tests "#1677 …" about these two cases in `tests/edit-tags.spec.js` pass in the three engines, and fail without the fix.

## Breaking changes

None. No line for the release notes: neither fault was in a release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `focus`: the end of an edit leaves the focus where the user put it.

## Impact

- **Source**: `onEditTagBlur` in `src/parts/events.js`, `onEditTagDone` in `src/tagify.js`.
