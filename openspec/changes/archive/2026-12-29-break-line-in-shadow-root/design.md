# Design

## Cause

On Enter, `onKeydown()` inserted the `<br>` at `window.getSelection().getRangeAt(0)`. For a caret in a shadow root, Chromium and WebKit give there a place at the host, outside the field.

## Decision

Read the caret with `getCaretRange()`, which knows the shadow root, and place it after the `<br>` with `collapse()`. The range is a copy, so the selection does not follow the inserted `<br>` by itself, and `collapseToEnd()` no longer fits: it would stay at the host.

`collapse()` on a place in the field takes the caret back when the user left while a late `beforeKeyDown` hook was awaited. In WebKit that was new: without a guard, a letter typed in the other field was lost. So nothing is inserted when

- the caret is not in the field: Chromium and WebKit move it with the focus, and a click in plain text moves it in every engine. It also covers a page without a selection, where `getRangeAt(0)` threw.
- `isInFieldElsewhere()` says that another field has the focus: Firefox leaves the caret in the field then.

## Rejected

Reading the caret when the key is pressed, so that a late line break still goes to its place after the user left. It needs a second path that moves no caret, for a line break that only Firefox made before, and only while it took the focus back.

## Limits

Enter with text selected adds the line break before that text and keeps the text. That is older, the same in a page and in the three engines, and has its own issue (#1805).

If the user starts to edit a tag while a late `beforeKeyDown` hook of Enter is awaited, the line break goes to the caret, which is then in the text of that tag. That is older: found in review, then seen in the three engines. The saved value stays right.
