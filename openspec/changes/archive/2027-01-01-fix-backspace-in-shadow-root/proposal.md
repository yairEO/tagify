# Proposal

## Why

In mix mode, with the field in a shadow root and `backspace: false`, Backspace deleted no text in Chromium and WebKit, anywhere in the field (#1831). Delete did not either. The setting is about tags.

## What Changes

- There, Backspace and Delete now delete text, as outside a shadow root and in Firefox. A tag next to the caret stays.
- A selection that the user deletes there goes too, with the tags in it, also as outside a shadow root.

It works when the tests "#1831 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
