# Design

## Cause

`onKeydown()` in `events.js` asks `document.getSelection()` whether the caret is next to a tag. In a shadow root, Chromium and WebKit answer that the caret is at the host. That is an element, and a caret in an element counts as one right after a tag, which `backspace: false` protects.

## Decision

When `document.getSelection()` is not in the input, `isCaretAfterTag` and `deleteKeyTagDetected` read the caret from `getCaretRange()`, which knows the place in the shadow root. What they ask stays the same. The fix replaces 3 lines by 6, two of them a comment. An outline made from the issue alone changed the same lines.

With no range there either, they read `document.getSelection()` as before. That happens in Chromium with a late `beforeKeyDown` hook, when the user went on to another field by then: without this the code would throw before it removes the tag.

After a paste right before a tag, WebKit in a shadow root has the caret in the input, between the two. `onKeydown()` puts it at the end of the text first (#1828), but finds it with the window's selection, which is at the host here. So a caret in an element, with a text right before it (`tagBeforeCaret`), does not count as one after a tag.

Outside a shadow root nothing changed in what was tried: 34 situations in the three engines, before and after the fix.

## Rejected

- Reading `getCaretRange()` always. This was the first version, and both reviews found its fault: it gives the start of a selection, not where the user began to select. Outside a shadow root, text selected backwards up to a tag was then no longer deleted, and a tag in some other selections was no longer kept. Seen in the three engines.
- Asking only whether a tag is next to the caret (`getNodeBeforeCaret()`, `getNodeAfterCaret()`). One line, and it also makes Backspace work on an empty line. But in Firefox it changes what "select all" and Backspace do with `backspace: false`, in every field: nothing today, and then everything would go. That is a choice of its own, not this issue.

## Limits, older and the same outside a shadow root

- With `backspace: false`, Backspace at the start of a line, an empty one too, does not delete the line break, and text selected from right after a tag is not deleted (#1847). In a shadow root, in Chromium and WebKit, this last one also holds for text selected backwards up to a tag.
- With `backspace: false`, Delete right after a tag changes nothing. That is in the spec.
- With `backspace: false` and a `beforeKeyDown` hook that answers late, Backspace right after a tag deletes the tag (#1848).
- With `backspace: false`, Ctrl+Backspace after a tag and a space deletes the tag in Chromium and WebKit (#1851). So does Backspace with an empty text node between the tag and the caret, in the three engines; whether a user can get there was not looked into.
