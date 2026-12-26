# Proposal

## Why

Inside a shadow root, with `a11y.focusableTags`, the keys on a focused tag or on its × do nothing, in every engine (#1625). With the suggestions list open, Backspace on a focused tag removes the last tag instead of the focused one. For the same reason `setReadonly(true)` leaves an open edit open, with its text not saved.

## What Changes

- The keys act on the element that has the focus inside the shadow root, as they do in the page.
- `setReadonly(true)` ends an open edit in a shadow root and saves its text, as it does in the page.
- In a read-only or disabled field no key on a focused tag edits or removes it. In the page Enter edited it, and in a disabled field Backspace and Delete removed it, and this change would have brought that into the shadow root.
- Enter on a focused tag no longer edits it with `editTags: false`, with `userInput: false`, or when the tag is read-only. In the page it did.
- `setReadonly(false)` and `setDisabled(false)` on a field that is not locked no longer take its focus. In the page they did, which added half-typed text as a tag.
- Backspace on the × of the last tag, with the list open and no hide transition, removes that tag only. It removed the tag before it too, also in the page.

It worked when the tests that this change adds to `tests/keyboard.spec.js` and `tests/readonly.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the page, where only faults go away, and the open list now closes after Backspace or Delete on the × of the last tag, as it did after Backspace on the tag itself. In a shadow root, ArrowDown no longer reopens the closed list of a field with `userInput: false`: it did so only because the input was not recognised, and it does not in the page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `readonly-and-disabled`: locking a field ends an edit in a shadow root too.
- `keyboard-and-focus`: the keys of focusable tags also work in a shadow root, and one key press removes one tag.

## Impact

- **Source**: `onWindowKeyDown` in `src/parts/events.js`, the Backspace case of the list's `onKeyDown` in `src/parts/suggestions.js`, and `setReadonly` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change; `a11y.focusableTags` already describes this behaviour.
- **Issues**: resolves #1625.
