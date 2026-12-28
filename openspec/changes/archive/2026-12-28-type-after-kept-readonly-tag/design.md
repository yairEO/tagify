# Design

## Cause

The browser deletes the readonly tags of a selection, and `onMixTagsInput()` puts them back at the range of the selection. That range is live and grows around what is inserted, so the tags are left selected. The next typed character replaces them, they are put back again, and because the number of tags changed the function returns before it looks for the pattern.

## Decision

1. Place a caret before the tags, in a page as #1753 already did in a shadow root, behind the same check of the focus.
2. Place it at the end of the text before the tag when there is one. With the caret in the field between that text and the tag, Backspace in Firefox deletes the tag, in a plain `contenteditable` too.
3. Before that, let `onInputDOMChange()` handle the changes so far (`takeRecords()`), as `placeCaretAfterInsert()` does. It puts a zero-width space before a tag at the start, and turns the `<br>` before a tag into text. Done later by the observer, that moved the caret to the end of the line above.
4. Put back the elements that were deleted, which `onMixTagsBeforeInput()` notes with all tags, and not new ones. An undo step of the browser can hold the deletion: Firefox joins text typed over a selection with the text typed next, and WebKit joins them after an undo that Tagify cancelled. Undo then puts the deleted element back. A new one stayed beside it, so the tag was there twice; the same one is only moved. It is what #1731 did for the last `<br>`.

A deletion by a program (`execCommand`) comes without a `beforeinput` in some engines. When the element is not known, a new one is made, as before.

Rejected, each tried in the three engines:

- The caret alone, with new elements: the tag twice after undo, in Firefox and WebKit. This is why #1753 left the page as it was.
- The caret as a place among the children of the field, which keeps Firefox from joining the two steps: Backspace then did nothing in Firefox, and with that repaired in `onKeydown()`, the tag was there twice again after other keys.

## Situations

Old and new code ran side by side in the three engines, in a page and in a shadow root: eight fields (the readonly tag first, last, alone, twice, next to another one, between ordinary tags, with line breaks), Backspace, Delete, Ctrl+X and typing over, with all or a part of the text selected, then `@k`, four undos, four redos and a character.

| After the deletion, in a page | Before | Now |
|---|---|---|
| `@k` | no list (Firefox, WebKit) | the list opens |
| Backspace, with text before the tag | nothing (all three) | deletes the text |
| type, then undo | nothing, except in Chromium with the whole field deleted | the typed text goes |
| type over, type on, undo, in Firefox | nothing | the deleted text comes back too: Firefox joins the steps |

Then random sequences of 20 keys (typing, deleting, selecting, moving, undo, redo), which look for a readonly tag that is there twice or lost: 90, 70 and 90 in each engine, the last on the final code. The old code doubled it in 2 of 90 in Firefox and 2 of 90 in WebKit, the new code in none of 750.

## Recorded, not coded

- In a shadow root, in Chromium and WebKit, `@` opens no list at all, with or without a deletion: `onMixTagsInput()` reads the text before the caret from the selection of the window, which is at the host. An older bug: #1780.
- With `duplicates: true`, a deleted readonly tag is not put back while another tag with its value is left: `onMixTagsInput()` compares values. An older bug, seen in the three engines: #1779.
- `@` typed over a selection that holds a tag, readonly or not, opens the list only with the next character, as before.
- The zero-width space before a tag at the start of the field is saved at once after the deletion, not with the next key. Fields hold such spaces already.
- Undo right after the deletion does nothing, as before: undo stops where Tagify changed the input.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.
- An IME in Firefox and WebKit. Simulated in Chromium, text composed over the selection gives the same as before.

## Open Questions

None.
