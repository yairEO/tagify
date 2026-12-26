# Proposal

## Why

A key pressed inside a tag also acts on the field around it:

- With the suggestions list open, Enter on a focused tag or on its × (`a11y.focusableTags`), or in a field of its own inside a tag (a custom template, for example a quantity), also adds the highlighted suggestion (#1634).
- In mix mode with `backspace: false` or `'edit'`, Backspace in such a field deletes nothing in Chromium and WebKit, and `'edit'` starts the edit of a tag (#1653).

## What Changes

- Enter on a focused tag only edits it, and Enter on a × only removes its tag, also with typed text left in the input. In select mode Enter on the focused value only chooses, when a suggestion of the open list is highlighted. After Enter or Space on its × the focus goes to the input (#1635).
- In a field inside a tag, Enter, Tab and ArrowRight no longer choose or complete a suggestion, in normal and select mode.
- In mix mode the input's key handler does nothing with the keys of such a field. This also covers Delete, which failed as Backspace did, and Enter, which put a line break inside the tag in Chromium and WebKit.

It worked when the tests "#1634 …", "#1653 …" and "in select mode with `a11y.focusableTags` …" in `tests/keyboard.spec.js` pass in the three engines, and fail without the fix, except those that `tasks.md` names. No mark is removed: none recorded this.

## Breaking changes

None in the API. With the list open, Enter that edits a focused tag or presses its × no longer asks the `beforeKeyDown` hook, as with the list closed. And a program can observe this: Enter in such a field now does what the browser does with it, also while the list is open and in mix mode. In a `<textarea>` it makes a new line, and in an `<input>` it may submit the form around it, as it already did in normal mode with the list closed. A template that does not want this prevents the key in its own `keydown` listener.

Line for the release notes: "Enter in a field inside a tag (a custom template) no longer adds the highlighted suggestion. The key is left to that field, so it can submit the form around it."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys on a focused tag, on its × and in a field inside a tag.

## Impact

- **Source**: `onWindowKeyDown` and `onKeydown` in `src/parts/events.js`, the list's `onKeyDown` in `src/parts/suggestions.js`, and a new helper `isFieldInTag` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `a11y.focusableTags` says what Enter does in select mode while a suggestion is highlighted.
- **Issues**: resolves #1634, #1635 and #1653.
