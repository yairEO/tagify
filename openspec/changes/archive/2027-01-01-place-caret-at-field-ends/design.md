# Design

## Cause

`setRangeAtStartEnd()` (`src/tagify.js`) always works on `node.lastChild`. The input of the other modes holds one text, so its start is the start of the input. In mix mode there are several nodes, and the last is the `<br>` that Tagify keeps there. A caret inside a `<br>` counts as in the input, so `getMixInsertRange()` accepts it, and a node inserted there is not shown.

## Decision

- `true` puts the caret at the start of the first text, or before the first child when that is an element. In the text, `getCaretGlobalPosition()` can measure the first letter.
- When the last child is a `<br>`, `false` puts the caret before it, in the node that is given.
- `getCaretGlobalPosition()` measures a caret before a `<br>` by that `<br>`. It measured what comes before the caret, which for a text of several lines gave the right edge of the widest line, or the line above, and the list with `position: 'text'` opened there. A `<br>` that the CSS hides, as it does outside mix mode, has no place, and is not used: the browsers leave one in the input when its text is deleted.

In mix mode no code of Tagify itself calls the method on `DOM.input`: its callers there pass the text of an edited tag. The test "#1687 with `backspace: 'edit'`, Backspace edits the last tag when setRangeAtStartEnd() put the caret at the end" passes as before, by another path. That test has a new row for a selection inside the `<br>`, which an app can still make.

The branch for a `<br>` also serves the text of an edited tag, and the input of the other modes, where Firefox may leave a `<br>` last: the caret goes before it there too.

Rejected:

- The version of the blind outline, which keeps the input as the node and gives the place of the `<br>` as the offset. It goes through the existing range, so `false` put the caret at the start in a shadow root in WebKit, and did not reach the end of the text in any engine when the page had no selection yet. `collapse()` does both.
- To refuse a caret inside a `<br>` in `getMixInsertRange()`: what is added would go to the end, but Enter would still go wrong, and so would `true`.

## Recorded, not coded

- With `true`, when the text of a custom tag starts with an icon, Chromium and WebKit put a letter typed next inside the icon, as they did before. Firefox puts it before the icon.
- With `backspace: false`, Backspace on an empty last line does nothing: `onKeydown` takes the `<br>` before the caret for a tag. So it is on `next` after Enter, which leaves the caret in the same place, and now also after `setRangeAtStartEnd(false)`. Found by reading.
- The list of a caret between a last tag and the `<br>` hangs from the line of text, as after a text, and no longer from the box of the tag.

## Evidence

The three tests of `tests/api.spec.js`, and the one of a list at the start of a text, fail on `next` at d7f8a6a8 and pass with the patch, in Chromium, Firefox and WebKit. The other new tests pass on `next` too: they fail on earlier versions of this patch, and keep the list in its place. Tried on fields that are empty, and that start or end with a text, a tag or a second line.

## Not verified

- The place of the list in a shadow root in mix mode.

## Open Questions

None.
