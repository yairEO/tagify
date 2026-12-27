# Proposal

## Why

Two older defects of a selected value in select mode, both from what its text lets the user do before an edit starts:

- A value with `editable: false` could be typed over, and the new text was saved (#1711). The README says that this property prevents editing.
- Bold text, typed after Ctrl+B or pasted before the first click on the value, came back after the user deleted it, and was then saved (#1717).

While fixing the second: in Chromium and WebKit, text typed after Ctrl+B during any edit of a tag, in every mode, was dropped without a word.

## What Changes

- The text of a selected value with `editable: false` cannot be typed in. It still takes the focus, so that Tab reaches the field and the keyboard opens the list.
- The text of a selected value, and of a tag being edited, is plain text: Ctrl+B does nothing there, and what is typed after it is saved.

It works when the tests "#1711 ..." and "#1717 ..." in `tests/select-mode.spec.js` and `tests/edit-tags.spec.js` pass in the three engines. Those that do not only guard what worked before fail without the fix (`tasks.md`). No mark is removed: none recorded this.

## Breaking changes

No event and no saved data changes, except in the defects above. An app can see one thing: the attribute `contenteditable` of the text of a select-mode value, and of a tag being edited, is `plaintext-only` where it was `true` (`false`, with a `tabindex`, for a value with `editable: false`), so its own `[contenteditable="true"]` no longer matches there. Line for the release notes: "In select mode, a value with `editable: false` can no longer be typed over. The text of a select-mode value and of a tag being edited is plain text only: its `contenteditable` attribute is now `plaintext-only`. Editing tags needs Firefox 136 or later."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: a value that is not editable; bold text.
- `validation`: bold text typed in an edit.

## Impact

- **Source**: the `tag` template, `editTag()`, `setContentEditable()` and `onWindowKeyDown()`, and one selector in `src/tagify.css`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing; it already says that `editable: false` prevents editing.
- **Issues**: resolves #1711 and #1717. #1247 asks for `plaintext-only` on the main input and on tags that can be edited: this does the tags, and the issue stays open for the input.
