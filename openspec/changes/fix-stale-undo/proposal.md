# Proposal

## Why

Tagify has no undo of its own: Control+Z and the redo keys (Control+Shift+Z, Control+Y) run the browser's, which knows only the browser's own edits of the input. When Tagify changes the input itself, the browser's earlier steps replay in the wrong place:

- In normal mode, after Enter made a tag of `abc`, redo puts `abcabc` in the input (Chromium, WebKit).
- In mix mode, after a suggestion replaced the typed `@k` with a tag, undo then redo types `@k` again: before the tag in Chromium and Firefox, on a new line after it in WebKit.

Two marks of the tests added by #1602 record them:

- `tests/keyboard.spec.js`, "undo and redo › after Enter made a tag, undo and {key} keep the tag and put no text back in the input" (two rows)
- `tests/mix-mode.spec.js`, "undo and redo › after a suggestion became a tag, undo and then redo with {key} give back the text and the tag as they were" (two rows)

A third mark of #1602 has another cause and stays (`design.md`, "Not part of this change").

## What Changes

`reference/01-fix.patch`:

- A `beforeinput` listener on the input, in every mode (`onBeforeInput`, `src/parts/events.js`), cancels an undo once Tagify has changed the input since the browser's last edit of it, and cancels a redo that has no undo of the same history to give back. The mix-mode work of `onMixTagsBeforeInput` moves into it unchanged.
- `onInput` notes the input as the browser's edit left it, before Tagify reacts; `this.state.history` holds what the listener knows. Both read the input through `historyContent()`, without attributes.
- The two marks go. The reason of the third names its cause.
- Two tests, from the review: "after Enter made a tag, undo takes back the text typed next and redo gives it back, and undo stops there" (`tests/keyboard.spec.js`) and "undo takes back text typed right after a chosen suggestion, also once Tagify has changed the classes of the tag" (`tests/mix-mode.spec.js`).

## Impact

A program can observe the difference: an undo or a redo that used to change the input after Tagify had changed it now does nothing, and fires no `input` event. Release notes line: "Undo and redo (Control+Z, Control+Shift+Z, Control+Y) in Tagify's input stop at changes Tagify made itself, such as a tag made by Enter or from a suggestion: they used to replay the typed text in the wrong place."

`dist/` is not rebuilt here.
