# Design

## Cause

The browsers' own fault. In a plain `contenteditable` with a line break (`<br>` or `\n`) right before an element that cannot be edited, there is no text for the caret to stand in. Chromium and WebKit put typed text before the line break, or Chromium loses it. Firefox replaces the line break. With a zero-width space before the element, all three put the text on its line.

## Decision

Tagify already keeps such a space before a first tag and between tags. Now also before a tag that starts a line:

- `fixCaretBetweenTags()`, which runs after a load and after each edit, also looks for a `\n` before the tag. `onInputDOMChange()` calls it for each tag that is added, instead of its own copy of the check, so a tag chosen from the list on such a line gets the space too. The readonly tags that `onMixTagsInput()` puts back get it there as well, so its own check for them (#1805) went.
- `placeCaretAfterInsert()` calls it before it places the caret, for a pasted line break: WebKit moves the caret to the line before at once, so a space added later is too late.
- Enter calls `keepPlaceBeforeTag()`, as Enter over a selection does (#1805). The caret stays before the space, so one Backspace takes the line break back.

`fixCaretBetweenTags()` no longer moves the caret. It did so for a load while the field has the focus, and with this change the caret would have jumped to the last line that starts with a tag. The caret works before the space, so nothing needs the move.

## Rejected

- Adding the space only when text is typed (`beforeinput`): WebKit has by then moved the caret to the line before, and nothing tells the two places apart.
- `execCommand('insertLineBreak')` for every Enter: undo would then take back a plain Enter too, which `undo-and-redo` settles otherwise.

## Limits

- With the caret between the space and the tag (after a click or ArrowLeft there), the first Backspace only passes the space, and the second one removes the line break. The same happens before a first tag and between two tags. Before this change that Backspace deleted the last letter of the line above in Chromium and WebKit, and the line break in Firefox.
- After Backspace deleted a tag that starts a line, the next Backspace deletes only the space that stood before it, so joining the lines takes one more press, as already after a first tag.
- With a `beforeKeyDown` hook that answers late, and text selected meanwhile that ends right before a tag, Enter leaves a needless space before that tag.
- In React, a `MixedTags` whose parent takes the zero-width spaces out of the value before it gives it back as `value` is loaded again after each edit, and the caret goes to the start. So it was already with a first tag.
- A readonly tag that is put back inside a `<b>` right after a `\n` gets its space only at the next edit: the observer sees only the children of the input.
- A `<br>` that a program puts before a tag that is already there, as with `injectAtCaret()`, gets no space. A `\n` gets it at once from `injectAtCaret()`, and at the next edit from other code.
