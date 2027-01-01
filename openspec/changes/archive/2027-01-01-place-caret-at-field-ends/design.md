# Design

## Cause

`setRangeAtStartEnd()` (`src/tagify.js`) always works on `node.lastChild`. The input of the other modes holds one text, so its start is the start of the input. In mix mode there are several nodes, and the last is the `<br>` that Tagify keeps there. A caret inside a `<br>` counts as in the input, so `getMixInsertRange()` accepts it, and a node inserted there is not shown.

## Decision

- `true` takes the first child instead of the last.
- When the node is a `<br>`, the caret goes before it, in its parent.

In mix mode no code of Tagify itself calls the method on `DOM.input`: its callers there pass the text of an edited tag. The test "#1687 with `backspace: 'edit'`, Backspace edits the last tag when setRangeAtStartEnd() put the caret at the end" passes as before, by another path. That test has a new row for a selection inside the `<br>`, which an app can still make.

The branch for a `<br>` also serves the text of an edited tag, and the input of the other modes, where Firefox may leave a `<br>` last: the caret goes before it there too.

Rejected:

- To refuse a caret inside a `<br>` in `getMixInsertRange()`: what is added would go to the end, but Enter would still go wrong, and so would `true`.

## Recorded, not coded

- With `true`, when the first child is an element that is no `<br>`, such as an icon in the text of a custom tag, the caret goes inside that element. No code of Tagify passes `true`.

## Evidence

The new tests fail on `next` at d7f8a6a8 and pass with the patch, in Chromium, Firefox and WebKit. Tried on fields that are empty, and that start or end with a text, a tag or a second line.

## Not verified

- A `node` in a shadow root in mix mode.

## Open Questions

None.
