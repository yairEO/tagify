# Proposal

## Why

With `createInvalidTags: false`, Enter puts a refused text back in the input. When the user typed on after that, undo and redo put the refused text in the input several times: `abc,abcabc` instead of `abc` (#1792).

## What Changes

- Undo stops at the refused text that was put back, and redo gives back only what was typed after it. This also holds after Tab, a blur and a typed delimiter, and in select mode.
- Undo right after the refusal leaves the caret after the text. In Chromium and WebKit it moved to the start, so `E` typed next gave `Eabc`.
- The same holds for text that a program adds with `document.execCommand('insertText')`.

It works when the three tests "#1792 ..." in `tests/keyboard.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
