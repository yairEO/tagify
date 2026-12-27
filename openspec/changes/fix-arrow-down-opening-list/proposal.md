# Proposal

## Why

ArrowDown opens the suggestions list of a field that has the focus. Two cases were wrong, in every engine:

- With `userInput: false`, ArrowDown did not open the list again after Escape closed it, and scrolled the page instead (#1636). A keyboard user had to leave the field and come back.
- In a field of its own inside a tag (a custom template, for example a quantity), ArrowDown changed the number and also opened the list (#1685).

## What Changes

- With `userInput: false`, ArrowDown on Tagify's input opens the list, and does not scroll the page when it did.
- When a tag or its × has the focus, ArrowDown that opens the list does not scroll the page either (#1756). This is where the focus is in select mode after a choice with `userInput: false`.
- ArrowDown in an `<input>`, `<textarea>`, `<select>` or editable element inside a tag no longer opens the list. On the × of a tag, or a button inside it, it still does.

It worked when the tests titled `#1636`, `#1685` and `#1756` pass in the three engines. No mark is removed: none recorded these.

## Breaking changes

None. In a custom template, a checkbox or another `<input>` that does not use the arrow keys no longer opens the list either.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: when ArrowDown opens the closed list.

## Impact

- **Source**: `onWindowKeyDown` in `src/parts/events.js`, and a helper shared with the list's `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `userInput`.
- **Issues**: resolves #1636, #1685 and #1756.
