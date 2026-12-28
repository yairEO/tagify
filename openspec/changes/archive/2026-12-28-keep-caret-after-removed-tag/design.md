# Design

## Cause

`removeNode()` in `removeTags()` joined the texts on both sides of the tag with `DOM.input.normalize()`. WebKit does not move the caret along when it joins texts.

## Decision

Delete that line. Its comment called it a best practice, and nothing needs it: the field is saved from the elements, and `getCharBefore()` reads past the end of a text node.

Rejected: `keepCaret()`, the first version of this change, which put the caret back after the joining. It took 35 lines, because WebKit reports the moved caret in two ways and selecting again can turn off bold or take the focus. The maintainer asked whether it was needed.

## Recorded, not coded

- When the removed tag stood inside a word (`@k[[a]]en`) and the user moves the caret to the second part and types, no list opens for `@ken`, since `onMixTagsInput()` reads one text node. It did in Chromium and Firefox. The text stays as typed.
- With `backspace: false`, Delete does nothing with the caret at the end of the text before the place of the removed tag: `onKeydown()` takes the end of a text node for the place before a tag. Once the caret is elsewhere, Delete works. The same check already stopped Delete at the end of a line.
- Older, not changed here: `removeTags()` takes the typed text out of the open list, so Enter makes no tag of it. It is #1800.

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
