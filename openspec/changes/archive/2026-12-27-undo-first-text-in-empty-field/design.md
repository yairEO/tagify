# Design

## Cause

Tagify keeps a `<br>` at the end of a mix field. A field created empty has none, until its first text is typed: then `onInputDOMChange()` adds one. The content is now not what the browser's edit left, so `onBeforeInput()` takes the `<br>` for a change by Tagify and cancels the undo. Where the undo did run (more text typed after it, which WebKit and at times Firefox undo as one step), redo put the text after that `<br>`, on a second line.

Every other empty mix field already ends with a `<br>`, since emptying it is a change that `onInputDOMChange()` sees. There, undo works since #1731.

## Decision

`onBeforeInput()` adds the `<br>` right before the browser inserts the first text. From then on such a field is like any other mix field, and what #1731 does for the last `<br>` covers it.

Only for an edit that inserts something (`inputType` starts with `insert`): Delete in an empty field also fires `beforeinput`, and a `<br>` would hide the placeholder of the focused field (`:empty` in `tagify.css`).

## Rejected

- Letting the undo through by not counting the first `<br>` as a change: redo then leaves an empty line before the text (found in #1736).
- A `<br>` in the empty field from its creation, or from its first focus: it hides the placeholder of a focused field, and the next `update()` would save a line break in a field nobody typed in.

## Situations

The old and the new code ran side by side in Chromium, Firefox and WebKit, 21 sequences: one and two pieces of text, single keys, text deleted again, everything deleted, Backspace, Delete, Enter, Shift+Enter or Ctrl+B first, undo before any text, a space, text with a line break, blur and focus in between, a field that was read-only, one emptied by `removeAllTags()` or loaded again, a suggestion. The page, the caret, the field, its height and the class for "empty" were compared after each key. Only undo and redo came out differently, as intended. In integrated mix mode the same holds, and in Chromium for text composed with an IME.

Then random sequences of typing, deleting, Enter, tags, undo and redo, starting from an empty field, for one minute per engine on each version (about 260 sequences each): undo and redo reached only contents seen since Tagify's last change, in Chromium and Firefox on both versions. WebKit went wrong 8 times on the old code (the extra line). On the new code it was flagged once, for "aa", Enter, Backspace, undo, which empties the field: WebKit undoes the typing and the deleting as one step.

## Recorded, not coded

- After the undo the original field holds a line break, not an empty string, as it does today after the text is deleted with Backspace. The field counts as empty.
- In Chromium and Firefox, text inserted by a program with `document.execCommand('insertText')` as the first text still cannot be undone: no `beforeinput` fires for it.
- When a program cancels `beforeinput` for the first text, the `<br>` stays in the empty field. The placeholder is then hidden until the blur, and an `update()` would save a line break. New with this change. `defaultPrevented` does not tell: a program's listener runs after Tagify's, so a clean-up would need a timer. No text is lost.

## Not verified

- Real Safari and Firefox on a desktop, and undo from the keyboard of a phone. The tests ran in Playwright's builds.

## Open Questions

None.
