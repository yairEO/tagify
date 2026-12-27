# Design

## Undo at the end of a mix field (#1731)

### Cause

A mix field ends with a `<br>`. When text is typed right before it, Chromium and WebKit take that `<br>` away, as part of the same undo step. `onInputDOMChange()` then added a new one. Two things went wrong:

- `onBeforeInput()` saw that the input was not what the browser's edit had left, took that for a change by Tagify, and cancelled the undo.
- Where the undo did run (WebKit, or after a second key), the browser put its own `<br>` back beside the new one: an extra line break, which was saved. Redo then put the text on that new line. The change `fix-stale-undo` recorded this as a defect of the browsers without a change of Tagify's. It was Tagify's second `<br>`.

### Decision

- `onInputDOMChange()` puts back the same `<br>` element that was taken away. The browser's undo inserts that element again, which moves it, so there is never a second one; its redo takes it away again, and Tagify puts it back again.
- `onBeforeInput()` does not count that last `<br>` as a change by Tagify. `onInputDOMChange()` adds it to `state.history.edited`, only when it puts a taken one back. Comparing with "the content and a last `<br>`" instead also accepted a `<br>` that Enter made, and the first `<br>` of an empty field, where redo then left an empty line.
- `state.history.typed` tells whether the user edited the input since Tagify's last change or since the last undo. `onBeforeInput()` took "the content is what Tagify left" for "nothing to undo", which is wrong once text was typed and deleted again. In Chromium the false change by Tagify had hidden this at the end of a mix field: without this flag, Ctrl+Z after typing and deleting a character there would have stopped working. When the edit of a tag ends, also without a change, another element takes the place of the tag, and the browser's steps belong to the old one. `onInputDOMChange()` sees that by `__tagifyReplacedBy` and takes back `typed` and the redo steps: with an equal content nothing else tells. Redo went wrong there before (after everything was deleted), and undo of a text typed over everything would have made it easier to reach. In normal mode it already worked, since the browser leaves a `<br>` in the emptied input.

### Rejected

- Not adding the `<br>` while the field ends with text: Enter, the caret and the saved line breaks rely on it being there.
- Removing Tagify's `<br>` in `beforeinput`, right before an undo: it needs a mark on the `<br>` to tell it from the browser's own, and its removal after a tag makes `onInputDOMChange()` remove that tag.
- Counting undo steps: the browsers join typed keys into steps by time.

## Undo after the same value was loaded

`parseMixTags()` clears `state.history.edited`: it replaces every node, and with an equal content nothing else tells. Since undo can now take back a text typed over everything, it would otherwise add the old text to the new one.

## `injectAtCaret()` with a `<div>` around a tag (#1732)

### Cause

`onInputDOMChange()` unwraps such a `<div>`, because Chrome makes one when Enter is pressed before a tag. It dropped the last child, which in Chrome's `<div>` is a `<br>`, whatever it was, and read `previousSibling.nodeName` without a previous sibling.

### Decision

- Only a last `<br>` is dropped, and the previous sibling may be missing. An empty text before the `<div>`, which an insert at the start of a text leaves, is removed first, as it is before a tag: it hid that the `<div>` is first in the field or on its line.
- `placeCaretAfterInsert()` notes the content of what was inserted, runs `onInputDOMChange()` until nothing is left to report (the unwrapped tag is a new change, which adds the zero-width space before it), and puts the caret after the last node that is still in the field.
- The field was saved while the `<div>` was there, with a line break for it. When it was unwrapped, `placeCaretAfterInsert()` saves again, so that the field does not hold a line break that the page does not show. By then the last `<br>` is there, so in a field that was empty the value ends with a line break, as it does after any typed key.

A `<div>` that starts with text goes on a new line, unless it is first in the field, and one that starts with a tag does not: that is how `onInputDOMChange()` unwrapped it before, and it stays.

Rejected: unwrapping in `injectAtCaret()`. A program that inserts the `<div>` with the DOM itself would still lose the tag.

## Situations

The old and the new code ran side by side in Chromium, Firefox and WebKit:

- 21 sequences of typing, Enter, Backspace, undo and redo at the end of a mix field: after a tag from a suggestion, a loaded one and a pasted one, after two tags, with and without `insertAfterTag`, two pieces of text, a new line, everything selected and deleted or typed over, a new line in the middle; and one in normal mode. The page, the caret and the field were compared after each key. With the new code the three engines agree, apart from how they join keys into steps (WebKit undoes the typing and the deleting together).
- 35 `injectAtCaret()` calls: seven kinds of `<div>` (text, tag, two tags, a `<br>` at the end, in several orders) into an empty field, after text, after a line break, in the middle of a text, and into a field that never had the focus. In all of them the page and the field now agree in the three engines, and the typed text follows.

## Recorded, not coded

- In a field that is empty when Tagify is created, undo of the first text does nothing, as before: there is no `<br>` that the browser could have taken away, and Tagify adds the first one. An older bug: #1739.
- After typing and deleting twice right after a tag, undo stops at the first point where the content is what Tagify left, so the first of the two is not given back. Undo never goes too far.
- A tag deeper than one level (`<div><div>#</div></div>`, `<div><b>#</b></div>`): nothing is lost, but the caret stays before the tag. Until now the tag was lost.
- A program that takes the last `<br>` away itself, after the user typed in the middle of the text: the next undo does nothing. No text is lost.
- A cancelled composition (IME) after a tag, then undo: nothing changes, tried in Chromium only.

## Not verified

- Real Safari and Firefox on a desktop, and undo from the keyboard of a phone. The tests ran in Playwright's builds.

## Open Questions

None.
