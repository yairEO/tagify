# Proposal

## Why

With the suggestions list open, ArrowUp, ArrowDown, PageUp, PageDown, Home and End in a field of its own inside a tag (a custom template, for example a quantity) move the highlight of the list and do nothing in that field (#1673): ArrowUp does not step an `<input type="number">`, and Home does not move the caret.

## What Changes

- In such a field the open list leaves these keys to the field. Enter, Tab and ArrowRight already did (#1634).
- Escape there still closes the list, and the arrow keys on the × of a tag, or on a button inside it, still move the highlight.

It worked when the tests "#1673 …" in `tests/keyboard.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the API. A program can observe that the arrow keys pressed in a field inside a tag no longer highlight a suggestion.

Line for the release notes: "With the suggestions list open, the arrow keys, Page Up, Page Down, Home and End in a field inside a tag (a custom template) now act on that field, and no longer move the highlight of the list."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys of a field inside a tag.

## Impact

- **Source**: the list's `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the paragraph on the keys of the suggestions list.
- **Issues**: resolves #1673.
