# Design

## Cause

The list's `onKeyDown` (`src/parts/suggestions.js`) listens on `window` and gets every key while Tagify has the focus. Its Backspace case removes the tag before the input when the input is empty. It returned when a tag had the focus (`isNodeTag`), but not when an element inside a tag had it. With the list closed nothing goes wrong: `onWindowKeyDown` leaves such an element alone.

## Decisions

- The Backspace case returns when the focused element is one of the field's tags or inside one.
- The tag's own text is the exception. In select mode it stands for the input, and has the focus without being in edit mode after Tab or a choice: Backspace there clears the value. The issue's own suggestion, `isWithinNodeTag` alone, breaks two existing tests of `tests/select-mode.spec.js`. The exception is for select mode only: a custom template in normal mode can have a text that is always editable, and Backspace there is not for the input.
- The focus, and whether a tag is edited, are read before the `beforeKeyDown` hook is asked, as the typed text is. Read after it, a focus that moved to the input meanwhile, or an edit that ended, still cost a tag. The other way round, Backspace pressed in the empty input acts on the tag before it also when the focus moves onto a tag meanwhile.
- Whether a tag is edited is read after the hook as well. With `backspace: 'edit'`, a second press answered after the edit started would otherwise edit the same tag twice, and Escape would then bring back a tag that looks edited.
- Only this field's own tags count (`getTagElms()`). `isWithinNodeTag` also finds the tag of another Tagify around this one, and Backspace in the input there would remove nothing.

## Left alone

- Enter in such a field, with the list open, adds the highlighted suggestion. It is another case of the same handler, and belongs with #1634 (Enter on a focused tag or ×). This change does not solve #1634.
- In select mode a click on a field inside the tag puts the focus in the text of the value. Tab reaches the field, and there this change applies: Backspace removed the value. Seen in the three engines.
- A Tagify inside a tag of another Tagify: with the outer list open and the focus in the text of an inner tag, Backspace can still remove the outer field's last tag. By reading; no issue or README line uses this.
- Mix mode, where the list ignores Backspace and `onKeydown` handles it. With `backspace: false` or `'edit'`, Backspace in a field inside a tag deletes nothing in Chromium and WebKit, and `'edit'` starts an edit. No tag is lost, and it was so before.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
