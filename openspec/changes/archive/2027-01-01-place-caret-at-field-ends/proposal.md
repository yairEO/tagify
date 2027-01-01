# Proposal

## Why

In mix mode `setRangeAtStartEnd()`, a method of the README, puts the caret in the wrong place. With `false` (the end) it lands inside the `<br>` that ends the field: what `injectAtCaret()` or `addMixTags()` adds next disappears, and a line break from Enter goes to the wrong place. With `true` (the start) it goes to the end too.

## What Changes

- `false` puts the caret after the last text or tag, and `true` before the first.
- A list with `position: 'text'` that is shown then opens at that caret.
- Nothing changes in the other modes while their input holds one text, as it does after typing.

It works when the "in mix mode, setRangeAtStartEnd() ..." tests in `tests/api.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "In mixed-content mode, `setRangeAtStartEnd(true, tagify.DOM.input)` puts the caret at the start of the text, and with `false` at its end. Until now, both put it in the line break that ends the field."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: the requirement of `setRangeAtStartEnd()` covers mix mode.

## Impact

- **Source**: `setRangeAtStartEnd()` in `src/tagify.js`, and `getCaretGlobalPosition()` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change: its row already says this.
- **Issues**: none found.
