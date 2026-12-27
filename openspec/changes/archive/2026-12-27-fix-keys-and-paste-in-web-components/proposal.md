# Proposal

## Why

A custom tag template may hold a web component with a field in its shadow root, for example a quantity. In that field:

- With the suggestions list open, ArrowUp, ArrowDown, PageUp, PageDown, Home and End move the highlight of the list and do nothing in the field (#1686).
- In mix mode, a paste goes to the text of the input or into the tag, and undo does nothing (#1679).

For a plain field in a tag, #1673 and #1672 fixed both.

## What Changes

- Both fixes now also hold for a form field or an editable element (`contenteditable`) in the open shadow root of a web component, also of one web component in another.

It worked when the tests "#1686 …" in `tests/keyboard.spec.js` and "#1679 …" in `tests/mix-mode.spec.js` pass in the three engines, and those about a web component fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the API. A program can observe that these keys no longer highlight a suggestion there, and that `paste` and `beforePaste` no longer come from there.

Line for the release notes: "The arrow keys, Page Up, Page Down, Home, End, paste and undo now work in a field of a web component inside a tag (a custom template), when its shadow root is open."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys of a field inside a tag.
- `mix-mode`: paste, undo and redo in a form field inside a tag.

## Impact

- **Source**: the list's `onKeyDown` in `src/parts/suggestions.js`; `onInput`, `onBeforeInput` and `onPaste` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the paragraph on the keys of the suggestions list.
- **Issues**: resolves #1686 and #1679.
