# Proposal

## Why

With the suggestions list open, Backspace in a field of its own inside a tag (a custom template, for example a quantity) also removes the last tag, in every engine (#1633). The user loses a tag while correcting a number.

## What Changes

- Backspace in such a field only acts in that field. With `backspace: 'edit'` it no longer starts an edit of the last tag either.
- This also holds when a `beforeKeyDown` hook answers after the focus has moved: what counts is where the focus was when the key was pressed. The same goes for Backspace in the text of a tag that is edited: when the edit ended before the hook answered, the last tag was removed.

It worked when the three tests "#1633 …" in `tests/keyboard.spec.js` pass in the three engines, and fail without the fix. Two more tests there hold what a simpler fix broke. No mark is removed: none recorded this.

## Breaking changes

None. Backspace on a focused tag, and on the text of a select-mode value, does what it did. With a late `beforeKeyDown` hook, Backspace pressed in the empty input now removes the tag before it also when the focus moved onto a tag before the answer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: Backspace in a field inside a tag, or in an edited tag, removes no other tag.

## Impact

- **Source**: the list's `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change; the row of `backspace` speaks of the empty input only.
- **Issues**: resolves #1633.
