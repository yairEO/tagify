# Design

## Cause

`injectAtCaret()` and `appendMixTags()` (`src/tagify.js`) placed the caret after the inserted node. Only then did the `MutationObserver` of the input call `onInputDOMChange()` (`src/parts/events.js`), which adds a zero-width space before a tag that is first or follows another tag, turns a `<br>` before the tag into a line break in the text, and adds the `<br>` that ends the field. Chromium does not move the caret along when a node is added before it in the same parent, and WebKit draws a caret at the end of the field after the new `<br>`. For a tag at the start of a line that has text, `onInputDOMChange()` itself put the caret before the tag, which is meant for Enter before a tag that was already there.

## Decision

`placeCaretAfterInsert()` takes the changes that the observer has not reported yet (`takeRecords()`), gives them to `onInputDOMChange()`, and then places the caret. The same work is done once, only earlier, so the content is complete before the caret is placed.

- It runs after `update()`: run before, the `<br>` at the end would be saved as a line break after a single `addTags()`.
- The caret is right before `add` fires, so a listener that moves the focus keeps it.
- The caret goes after the last inserted node that is not an empty text, since `onInputDOMChange()` removes an empty text at the end of the field.
- Without changes it does nothing more. A field created with `readonly` or `disabled` has no observer, and outside mix mode the observer watches nothing; `onInputDOMChange()` would add a `<br>` to the input there.

Rejected:

- Placing the caret again later, from a timer or a microtask, as the trial in the issue did: it would take the caret from what the user or a listener did meanwhile, and a key pressed at once would still be early.
- Adding the zero-width space and the `<br>` in `injectAtCaret()` too: a second copy of what `onInputDOMChange()` does, and the start of a line would stay wrong.

## Situations

27 situations ran on the old and the new code in the three engines, each with the next key at once and 150 ms later: `@aa`, `@aa ` and `@aa @bb` into an empty field, after pasted and after typed text, two lines, before, after and between tags, on a new last line, before the text of a new line, in the middle of a text, over a selection, two pastes; `addTags()` once and twice, with the focus and without, with and without `insertAfterTag`; `injectAtCaret()` with text, empty text and a tag; a suggestion chosen with Enter. With the new code the typed text follows the inserted one in every one of them.

One other difference: two `addTags()` calls in a row save the line break of the last `<br>` at once in Chromium and Firefox too, as WebKit did. The next typed character saves it anyway.

In Chromium and WebKit, undo right after typing after a tag at the end of the field does nothing: they replace the last `<br>`, Tagify adds it again, and `onBeforeInput()` then cancels the undo. It was so for a tag pasted after text. For a mention pasted into an empty field, Chromium could undo until now, because the text was typed before the tag.

## Recorded, not coded

- With the caret in the field, `injectAtCaret()` and `addTags()` now place it after `updateValueByDOMTags()`, which fires `dropdown:updated`, and `dropdown:hide` when no suggestion is left. A listener of these two that moves the focus loses it again, which is new there; without a caret in the field, `addTags()` already did so. No use of it was found: `add` is the event for that, and its listener keeps the focus. A focus check would leave the caret unplaced after a click on a button that inserts a tag.
- `injectAtCaret()` of a `<div>` that holds text and then a tag, into an empty field: `onInputDOMChange()` throws, as before, but now to the caller instead of the console. In a field with text the tag is lost, before and now. An older bug: #1732.
- Undo after a tag at the end of the field (above): an older bug too, #1731.

## Not verified

- Real Safari and Firefox on a desktop. The tests ran in Playwright's builds.

## Open Questions

None.
