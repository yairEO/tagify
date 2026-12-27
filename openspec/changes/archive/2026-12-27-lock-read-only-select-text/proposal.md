# Proposal

## Why

In select mode, a value whose data has `readonly: true` could be typed over, and the typed text was saved in its place, without the property (#1722). In the other modes such a tag cannot be edited, and the README says that only tags that are not read-only can be. #1711 was the same for `editable: false`.

## What Changes

- The text of a selected value with `readonly: true` cannot be typed in. It still takes the focus, so that Tab reaches the field and the keyboard opens the list, from which another item can be chosen, as before.
- With `backspace: 'edit'`, Backspace no longer edits a read-only tag, in normal mode either.
- The README says that `editTags: false` does not stop typing over a select-mode value, and that `userInput: false` does. The behaviour is not changed.

It works when the tests "#1722 ..." in `tests/select-mode.spec.js` and `tests/edit-tags.spec.js` pass in the three engines. The one that chooses from the list guards what worked before; the others fail without the fix. No mark is removed: none recorded this.

## Breaking changes

No event and no saved data changes, except in the defect above. Line for the release notes: "In select mode, a value with `readonly: true` can no longer be typed over. With `backspace: 'edit'`, Backspace no longer edits a tag with `readonly: true`."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: a value that is read-only.
- `keyboard-and-focus`: Backspace after a read-only tag.

## Impact

- **Source**: the `tag` template and `setContentEditable()`, through one new helper, `isTextLocked()`, and the two handlers of Backspace. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `editTags`.
- **Issues**: resolves #1722.
