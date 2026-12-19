# Design

## Cause

The browser keeps one undo history of its own edits (typing, deleting, pasting natively). Tagify also changes the input by script: `input.set('')` after a tag is added in normal mode, and in mix mode `prefixedTextToTag` and `replaceTextWithNode` replace the typed `@k` with a tag. The browser's history does not hold these changes, and its steps record positions in the input as it was. Replayed after a script change, a step lands elsewhere.

A probe on 2026-12-19 (three engines, Windows) recorded every `beforeinput` and every mutation of the input:

- normal mode, `abc` then Enter: the input loses its text node by script; undo changes nothing visible; redo inserts `abcabc` in Chromium and WebKit, nothing in Firefox.
- mix mode, `hi `, `@k`, the suggestion `kenny` clicked: six mutations by script after the two typed steps; undo removes `hi ` in WebKit; redo writes `hi @k` before or after the tag.
- `beforeinput` fires with `inputType` `historyUndo` and `historyRedo` for Control+Z, Control+Shift+Z and Control+Y (where they redo) in the three engines, and is cancelable there: with `preventDefault()` the input stays as it was.

## Decision

Cancel what would replay stale steps, and let the rest through (maintainer, 2026-12-19: "cancel stale undo").

`onBeforeInput` compares the input with what the browser's last edit left (`state.history.edited`, written first thing in `onInput`, before Tagify reacts to the edit). When they differ, Tagify changed the input since: that content is the **base**, before which the browser's history is stale, and nothing undone is left to redo.

The comparison reads `historyContent()`: the text, the tags and the line breaks of the input, without attributes. Tagify changes the classes of tags from timers without an edit (`tagNoAnimation` 300 ms after `prefixedTextToTag`, `flashTag`); compared as `innerHTML`, such a class made the input look changed by Tagify, and undo of text typed right after a chosen suggestion was cancelled (finding of the review, test "undo takes back text typed right after a chosen suggestion…").

- `historyUndo` at the base is cancelled, and so is any redo after it: WebKit moves even a cancelled step to its redo history, and a redo then replayed `abcabc` (seen in the test "after Enter made a tag, undo takes back the text typed next…"). Above the base, undo is let through and counted.
- `historyRedo` is let through only while the count of undos let through since the base, minus the redos since, is above zero. Chromium and Firefox fire no `historyRedo` when their redo history is empty; WebKit fires one and acts on stale steps, so the count is needed.
- Any other edit empties the browser's redo history, and the count with it.

Undo of text the user typed after a script change still works, down to the base (`undo, and redo with {key}, of text typed in the input…`, `undo brings back the text and the tags of a deleted selection…`).

### Alternatives rejected

- *Make Tagify's changes edits of the browser* (`document.execCommand`). Undo would then undo Tagify's change: after Enter, `abc` back in the input next to the tag `abc`, which the test of that case rules out.
- *Cancel every undo and redo in the input.* It takes away undo of typed text, which works today and is tested.
- *Count the user's edits instead of comparing the content.* The browser joins several key presses into one step (Chromium by the time between them), so a count of edits overstates the steps and lets an undo reach the stale ones.
- *A MutationObserver to tell script changes from the browser's.* Tagify reacts inside the same `input` event as the browser's edit, so the records of both arrive in one batch.

## Not part of this change

The mark of `tests/mix-mode.spec.js`, "undo, and redo with {key}, of text typed after a tag change only that text": Chromium and WebKit add a `<br>` themselves when they undo text after a tag at the end of the input, and redo then puts the text after it, on a new line. No script change happens between the steps, so this fix does not reach it. The maintainer chose to keep the mark, with its reason naming that cause (2026-12-19).

## Not verified

- An undo whose result differs from the base (a browser that leaves another node behind) is not recognised as the base, and the next undo reaches the stale steps, as today. The `<br>` of the mark kept above is one such case: after a tag made by a typed delimiter (no no-break space after it), text typed after it, and two undos, the second may replay the typing of the tag (suspected by the review, not tried).
- A change by Tagify inside `onInput` before its first line would count as the browser's: there is none today (the review checked `input.set()` on a delimiter, `prefixedTextToTag`, `fixCaretBetweenTags`, the readonly tags put back, and `onInputDOMChange`, which all run after it).
- Undo during an IME composition, and undo in a tag being edited, which is not the input and keeps the browser's behaviour.
- macOS (Command+Z, Command+Shift+Z) and Android keyboards.
- Internet Explorer's `onInputIE` path does not write `state.history.edited`.

## Answers of the maintainer

2026-12-19: cancel stale undo and redo (the two marks above); keep the third mark with its cause named.

## Open Questions

None.
