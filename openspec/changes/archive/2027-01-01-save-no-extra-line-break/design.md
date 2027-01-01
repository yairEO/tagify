# Design

## Cause

Tagify keeps a `<br>` as the last child of the mix-mode input, against a caret bug of Chrome (`loadOriginalValues()`, `onInputDOMChange()`). `getMixedTagsAsString()` (`src/tagify.js`) wrote every `<br>` as `\r\n`, that one included. On load the saved line break becomes text, and a new `<br>` comes after it.

## Decision

`getMixedTagsAsString()` leaves out a `<br>` that is the last child of `DOM.input`. Its last line no longer has to take that line break off to see that a field is empty.

The helper `fieldValue` of `tests/mix-mode.spec.js` accepted one line break at the end. It now compares exactly, so every test that uses it guards this. One test expected a `change` after undo had brought the first text back. It now expects none, and has a new title.

Rejected:

- To take one line break off the end of the result: a text given to `loadOriginalValues()` that ends with `\r\n` would lose its own, when no `<br>` follows it.
- To keep no `<br>` in the input: it is there against the caret bug, and undo relies on it (#1731, #1739).
- To fire `change` whenever the user typed: it needs a new flag, and a native field does not do it.

## Recorded, not coded

- A field where a tag comes first, starts a line or follows another tag still fires `change` after a text was typed and deleted again. The cause is another: the zero-width space that Tagify puts before such a tag is in the saved text, and the load saves before it is there.
- A text saved by an earlier version keeps its empty line: it looks the same as one the user typed.
- In Firefox, Enter, a letter and Backspace at the end save one line break too many. Firefox adds that one to the text itself. It was two too many.
- Some tests still accept a line break at the end (`\n?` in their own patterns in `mix-mode.spec.js` and `original-field.spec.js`). They are left as they are.
- A program that adds a `<br>` at the end of a field created empty, also with `mixMode.insertAfterTag`, or over a selection that holds the last `<br>`: that line break is no longer saved.
- In a field created empty, the first Enter is not saved until something follows it, as before. Enter twice and nothing else is now saved as one line break, and was two.

## Evidence

- The new tests fail on `next` at d7f8a6a8 and pass with the patch, in Chromium, Firefox and WebKit. The renamed undo test is skipped in WebKit, as before.
- A field that was saved, loaded and changed three times got three empty lines on `next`, and none with the patch.

- The line break of the user stays when the text after it is deleted, by Delete, Backspace or a cut, in the three engines. Firefox was thought to take the last `<br>` with that text.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
