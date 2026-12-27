# Proposal

## Why

Two older defects of select mode, both seen when the user moves through a selected value:

- With `enforceWhitelist`, the text of a value reached with Tab could be typed in until the focus left (#1724). After a click on it the same keys change nothing (#880).
- With a field of its own inside the tag (a custom template), a click on the value and then Tab, or a click on that field, put the focus on the page, and what was typed next was lost (#1697). The first click on a button inside the tag was lost the same way.

## What Changes

- With `enforceWhitelist`, the text of a value cannot be typed in, however it is reached. Backspace and Delete there remove the whole value, as the README says, also after Tab and with the list closed.
- When the user goes from the text of a tag being edited to a field or a button inside the same tag, the edit ends as before, and the tag element stays: that field keeps the focus and what it holds, and a click on that button reaches it. This holds in every mode.
- A click on a form field inside a tag no longer starts an edit of that tag, which took the focus from the field: a click in select mode or with `editTags: 1`, and a double-click in the other modes. The list opening while such a field gets the focus no longer moves the caret out of it.

It works when the tests "#1724 ..." and "#1697 ..." in `tests/select-mode.spec.js` pass in the three engines; each fails without the fix. No mark is removed: none recorded this.

## Breaking changes

No event and no saved data changes, except in the defects above. An app can see that the text of a select-mode value with `enforceWhitelist` has `contenteditable="false"` and a `tabindex` until it is clicked, as a value with `editable: false` has. Line for the release notes: "In select mode with `enforceWhitelist`, the value can no longer be typed in after Tab, and Backspace or Delete removes it, also when a `beforeKeyDown` hook refuses that key, as after a click. When the user goes from the text being edited to a field inside the same tag (a custom template), that field keeps the focus; a button there gets its click."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: an enforced value reached with Tab; a field inside the tag of the value.

## Impact

- **Source**: `isTextLocked()`, the end of an edit (`onEditTagBlur()`, `replaceTag()`, a new `swapTagElm()`), and `onDoubleClickScope()`, `onFocusBlur()` and `onWindowKeyDown()`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing; the row of `enforceWhitelist` already says this.
- **Issues**: resolves #1724 and #1697.
