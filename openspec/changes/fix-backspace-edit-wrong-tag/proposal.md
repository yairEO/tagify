# Proposal

## Why

In mix mode with `backspace: 'edit'`, Backspace right after an edit was confirmed opened the last tag of the field, not the one before the caret (#1687). What the user then typed went into the wrong tag. The same happened wherever the caret stood between two children of the input.

## What Changes

- Backspace edits the tag right before the caret.
- With no tag there, with a readonly one, or with text selected, Backspace does what it does with `backspace: true`. It opened the last tag or, with a readonly tag or selected text, the tag before.
- Delete deletes what follows the caret, as with `backspace: true`. It opened a tag too, although the setting is about Backspace.

It worked when the tests "#1687 …" pass in the three engines. No mark is removed: none recorded this.

## Release notes

In mix mode with `backspace: 'edit'`, Delete no longer opens the tag before the caret, and Backspace no longer opens a readonly tag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: which tag Backspace edits, and when it edits none.

## Impact

- **Source**: `onKeydown()` in `src/parts/events.js`, and the new `getNodeBeforeCaret()` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It describes `backspace` as the setting of the Backspace key, which is now so.
- **Issues**: resolves #1687.
