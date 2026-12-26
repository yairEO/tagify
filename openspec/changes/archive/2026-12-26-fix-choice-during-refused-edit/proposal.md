# Proposal

## Why

An edit of a tag that is refused stays open, also after the user went on to type in the field. A suggestion chosen for that typed text then replaced the tag of the refused edit, and the typed text stayed text (#1670). So the user lost a tag. The issue reports mix mode; normal mode did the same.

## What Changes

- When Tagify's input gets the focus, `state.editing` is reset. The refused edit itself stays open: the tag keeps its look and its text, and a click on it goes on with the edit.
- In mix mode in Firefox, the caret stayed in the text of the refused tag when the input got the focus without a click (Tab, `focus()`), and the typing went on in the tag. The caret now goes after the tag.
- In mix mode, Enter in the text of an edited tag no longer puts a `<br>` there. In Firefox the typing beside the tag went to that `<br>`. It also was the cause of the extra spaces of #1641.

It worked when the tests "#1670 …" and "#1641 …" pass in the three engines. No mark is removed: none recorded this.

- `editTag()` on a tag that is already being edited goes on with that edit, and does not start a second one.

## Release notes

While a refused edit is open and the input has the focus, `tagify.state.editing` is `false`, so the README recipe that submits a form on Enter submits it then. A click on another tag fires `click` and can start its edit, and Backspace directly after a tag in mix mode removes it, as when no refused edit is open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: which tag a chosen suggestion is for.
- `keyboard-and-focus`: the keys while a refused edit is open, and Enter in an edited tag of mix mode.

## Impact

- **Source**: `onFocusBlur()` and `onKeydown()` in `src/parts/events.js`, `editTag()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It calls `state.editing` "user not editing a tag" when it is not set, which is now so.
- **Issues**: resolves #1670 and #1641.
