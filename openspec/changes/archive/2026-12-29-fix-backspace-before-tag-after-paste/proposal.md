# Proposal

Written after the fix, which is 4 lines, and before the pull request.

## Why

In mix mode, after a paste right before a tag, Backspace in Firefox deleted that tag and left the pasted text. With a readonly tag there, the first Backspace did nothing (#1828).

## What Changes

- Backspace deletes the last pasted character, as in Chromium and WebKit.
- With `backspace: false`, Backspace did nothing there in all three engines. It now deletes the character too: the setting is about tags.

It works when the tests "#1828 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
