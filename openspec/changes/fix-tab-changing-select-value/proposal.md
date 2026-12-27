# Proposal

## Why

In select mode, moving through the field with Tab can change the value, with nothing typed. When a custom `tag` template shows more than the value, such as a button labelled "edit", `Ann` becomes `Annedit` (#1696). With `tagTextProp`, and no custom template, an item without that property, or with a number in it, is replaced by its text and loses its other properties.

## What Changes

- When the focus leaves the text of a select value, only that text is compared with the value, not the text of the whole tag. In a custom template without the class `tagText`, it is the text of the editable element that lost the focus.
- It is compared with what the tag shows: the `tagTextProp` property or, without one, `value`, as text.

It works when the tests "#1696 …" in `tests/select-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "In select mode, moving through the field with Tab no longer changes the value when a custom tag template shows other text next to it, or when the value lacks the `tagTextProp` property."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: leaving the value without typing in it.

## Impact

- **Source**: `onFocusBlur` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1696.
