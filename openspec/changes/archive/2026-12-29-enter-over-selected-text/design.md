# Design

## Cause

On Enter, `onKeydown()` inserted a `<br>` at the start of the selected range, and never deleted what the range held.

## Decision

Over a selection, the browser makes the line break: `execCommand('insertLineBreak')`, through the functions that already delete a range (`askBeforeDeletingTags()`, `deleteMixRange()`), which got the command as a parameter. The deletion and the line break are one edit of the browser, so undo brings the text and the tags back, `onInput()` saves the field, fires `remove` and puts readonly tags back, as after any edit.

A tag right after the selection gets a zero-width space before it (`keepPlaceBeforeTag()`). Without it, Chromium and WebKit add a second line break there.

When the user went on before the hook answered:

- only the caret or the focus moved, as when a dialog asks: a script deletes the selection, as after Delete, without undo and without a line break.
- the content changed: only the tags go, and there is no line break, since the user may have typed over the selection.

With a late `beforeKeyDown` hook, only a selection that was there when the key was pressed is replaced. One made later stays, and gets the line break before it, as until now.

Ctrl+Enter and Cmd+Enter delete nothing: many programs send the text on them, and would send it without the selected part. They still add a line break before the selection, as until now.

A selection that ends inside a tag, as a mouse makes it, leaves that tag. Firefox does nothing on such a range, and Chromium adds a second line break.

## Rejected

- Deleting with `forwardDelete`, then inserting the `<br>` as before: undo stops at the `<br>`, so the text that Enter replaced was lost.
- Deleting with `forwardDelete`, then `insertLineBreak`: two undo steps in Firefox, and an extra line break before a readonly tag.
- The browser's line break for every Enter, also without a selection: undo would then take back a plain Enter too, which a scenario of `undo-and-redo` settles otherwise.
- With a late `beforeKeyDown` hook, no line break once a button has the focus: `/code-review` proposed it, since the selected text goes. A button may belong to the dialog that answers the hook, so Enter without a selection works then too (#1795).

- A line break also when a dialog answered `beforeRemoveTag`. A script had to insert it, put a zero-width space before a tag that followed, and move the caret after it once the focus was back: 30 lines for a rare case. The maintainer chose to drop it (2026-12-29). No typed text is lost without it.

## Limits

- As after Delete, undo does not bring the text back when a readonly tag was in the selection.
- In WebKit a tag that undo brings back may lack its data (#1768), as after Delete.
- Backspace after Enter put a readonly tag at the start of a line: the first Backspace only passes the zero-width space, as between two tags.
- The fault of a letter typed right before a tag at the start of a line, without a selection, is #1809.
- A program that sends the text on plain Enter has to reject `beforeKeyDown` for it, or the selected part is replaced before it is sent. Until now such an Enter added a line break to the text.
