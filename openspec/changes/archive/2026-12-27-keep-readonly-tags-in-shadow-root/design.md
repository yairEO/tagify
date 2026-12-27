# Design

## Cause

The browser deletes the readonly tags of a selection, and `onMixTagsInput()` puts them back at the range of `window.getSelection()`. In a shadow root Chromium and WebKit give a range at the host, so the tags went next to the host's children, outside the field. `value` was then rebuilt from the field, without them.

## Decision

When that range is outside the input, read the place with `getCaretRange()`, which knows the shadow root, put the tags back there, and place a caret before them. In a page, and in Firefox, the range of the selection is in the input, and nothing changes.

`getCaretRange()` gives a copy, so the selection does not follow what is inserted: the caret is placed by hand, behind the check that keeps Tagify from taking the caret from another element. The place is read before a `remove` listener runs, which may move the caret.

The call of `setRangeAtStartEnd()` that is gone never did anything: `fragment.lastChild` is `null` once the fragment is inserted.

Rejected, each tried in the three engines:

- To place no caret. In WebKit, typing and then undoing brings the deleted tag back beside the kept one.
- To select the tags that were put back, as happens in a page. The next typed character then replaces the tag with a new element, and no undo brings anything back.
- To do the same in a page and in Firefox. It would repair #1760, but in Firefox, typing over the selection, typing on and undoing gives the readonly tag twice.

## Situations

Old and new code ran side by side in the three engines, in a page and in a shadow root: nine fields (the readonly tag first, last, alone, twice, next to another one, between ordinary tags, with a line break), Backspace, Delete, Ctrl+X and typing over the selection, with all or a part of the text selected; then a character was typed, and undone. In a page, and in Firefox, nothing changed. In a shadow root the field holds the same as in a page, with one difference in Chromium: after everything but the tag is deleted, text typed next lands before the tag, as in Firefox and WebKit, and in a page after it.

Text composed with an IME over a selection, simulated in Chromium: the same text as in a page.

## Limits

- Undo right after such a deletion does nothing, as in a page: undo stops where Tagify changed the input (`undo-and-redo`). In a shadow root in Chromium and WebKit it used to bring the text back, because the tag was not put back. Text typed after the deletion can be undone.
- Safari before 17 has no `getComposedRanges()`: there no place is found, and the tag is still lost. It is no longer added to the page next to the host. Tested in WebKit with that method taken out.
- The check of the focus has no test: no way was found for a user to reach it.

## Not verified

- An IME in WebKit.
- Safari on a real desktop, and Safari before 17. The tests ran in Playwright's builds.

Older bugs found on the way, not touched here:

- In a page in Firefox and WebKit, the tag that was put back is left selected, so typing `@` right after the deletion opens no list: #1760.
- With `keepInvalidTags`, a `remove` listener that moves the focus makes the readonly tag go too, in the three engines: #1761.

## Open Questions

None.
