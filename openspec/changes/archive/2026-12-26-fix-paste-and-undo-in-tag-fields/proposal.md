# Proposal

## Why

In mix mode, a paste in a form field of its own inside a tag (a custom template, for example a quantity) does not reach that field, and Ctrl+Z in it undoes nothing. In Chromium and WebKit the pasted text is also not saved (#1672).

The same cause loses text: after a click on a checkbox in a tag, Ctrl+Z deletes text that was typed before the tag was made.

## What Changes

- A paste in an `<input>` or `<textarea>` inside a tag is left to the browser, as it is in normal mode. Such a paste no longer calls the `beforePaste` hook and fires no `paste` event.
- Undo and redo of what the user did in such a field work, and still stop at Tagify's own changes of the text around it.

It worked when the tests "#1672 …" in `tests/mix-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the API. A program can observe that `paste` and `beforePaste` no longer come from such a field.

Line for the release notes: "Mix mode: paste, undo and redo work in a form field inside a tag (a custom template)."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: paste, undo and redo in a form field inside a tag.

## Impact

- **Source**: `onInput`, `onBeforeInput` and `onPaste` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of the `paste` event.
- **Issues**: resolves #1672.
