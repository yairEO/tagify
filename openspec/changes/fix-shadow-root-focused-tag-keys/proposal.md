# Proposal

## Why

Inside a shadow root, with `a11y.focusableTags`, the keys on a focused tag or on its × do nothing, in every engine (#1625). With the suggestions list open, Backspace on a focused tag removes the last tag instead of the focused one.

## What Changes

- The keys act on the element that has the focus inside the shadow root, as they do in the page.
- Backspace on the × of the last tag, with the list open and no hide transition, removes that tag only. It removed the tag before it too, also in the page.

It worked when the tests that this change adds to `tests/keyboard.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys of focusable tags also work in a shadow root, and one key press removes one tag.

## Impact

- **Source**: `onWindowKeyDown` in `src/parts/events.js`, and the Backspace case of the list's `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change; `a11y.focusableTags` already describes this behaviour.
- **Issues**: resolves #1625.
