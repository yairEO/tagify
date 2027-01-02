# Design

## Cause

`replaceTextWithNode()` (`src/tagify.js`) looked for the typed value right before the saved caret, `state.selection`. `state.tag` still describes the value after the caret moved without typing, but the blur saves the caret at its new place. There the value was not found, and the function returned `true` ("replaced") without placing the tag: `tagify.value` had it, and the field did not. When the saved caret is in the input itself, as at the start of the field after a script put it there, not in a text node, `splitText` threw.

With the focus kept, the caret saved while typing was still there, so the tag replaced the value wherever the caret was.

## Decision

The maintainer, on 2027-01-01: "At the cursor. I pass on: at the cursor, but replace `@jo` while the cursor is still in it". A click on a button does not move the caret: the one saved at the blur counts.

- The typed value is found by `state.tagStart`, a Range right after its prefix that the browser moves along with the text (#1787), and no longer by the caret and a search for the same text.
- `addMixTags()` takes the caret of `getMixInsertRange()`: that of the moment, or else the saved one. While it is in the typed value or right after it (`isAtTypedTag()`), `prefixedTextToTag()` replaces the value. Otherwise the tag takes the way of any other tag, `appendMixTags()`, which puts it at the same caret.
- A value with a space may be a whole sentence: after `Hi @all, see you at noon` Tagify counts everything after the `@` as the typed value. Once the caret moved back into such a value, the tag goes to the caret, so no text of the user is deleted. The maintainer's words do not name this case; the maintainer accepted it on 2027-01-02.
- A picked suggestion is told by the argument `'select'`, which `selectOption()` already passed and `addMixTags()` ignored. It and a typed delimiter (#1249) replace the value wherever the caret is, as before.
- `replaceTypedTag()` now hands over the place of its typed tag in `state.tagStart`, no longer in `state.selection`.
- A tag that goes elsewhere ends the typed value: `state.tag` is `null` and an open list closes. Otherwise Enter would belong to that list, and a suggestion picked from it could look for a text that the new tag has split. `state.tag` is cleared before `hide()`, which would keep the list closed for that value (`state.flaggedTags`), so typing on in it opens the list again. `mixMode.matchedPatternCount` starts again at 0, as after Enter: the new tag may split the text, and a count that went down would keep the list closed for one letter.
- A delimiter typed right after the pattern character (`@ joe`, with a space as the delimiter) adds no tag: `onMixTagsInput()` checks that the delimiter came after the value. Before, the letter after it was added to `tagify.value`, fired `add` and `remove`, and was never shown. Without the check, the fix would do that for every letter.

Rejected:

- To replace the value wherever the caret is (the first proposal): the maintainer chose against it.
- To leave out `setStateSelection()` on the blur: without the focus there would be no caret to add at.
- To search for the typed text around the caret (the first version of this fix). Both reviews found that it replaces other text that is the same: the `@` of `bob@x.com` while `@` is typed last, or `@jo` of `@john`. It also made a tag of a word typed after `@` and a space, when the space is a delimiter.

## Recorded, not coded

- `@jo @jo` or `@jo @ke` with the caret in the first one: only the value typed last is a typed value, so the tag goes at the caret, also in the middle of `@jo`. The maintainer accepted this on 2027-01-02.
- With the caret at the end of `Hi @all, see you at noon`, the tag still replaces everything from the `@` on, as before. The maintainer accepted this on 2027-01-02, and asked for no separate fix.
- When a script takes the focus out of the field (`input.blur()`), WebKit forgets the caret, and the tag goes at the end of the text, as it does for plain text. Before, this threw. A real click on a button keeps the caret in the three engines.
- A caret that a script puts between the text and the last `<br>` (`setRangeAtStartEnd(false, tagify.DOM.input)`) is not in the text of the value: the tag goes right after it. Before, this threw. The End key, Ctrl+End and a click after the text put the caret in the text, in the three engines.
- When the focus left the field while the list was open, Tagify keeps the list of that value closed afterwards (`state.flaggedTags`, by its offset in the text). So the user who goes back and types on gets no list, with or without a tag added at the start of the field. This is as before. With the focus kept, or with the tag added right before the value, the list opens.
- A selection that starts before the typed value is replaced by the tag, as with any other tag. Before, with the focus kept, only the value was.
- The user who goes back into the value after a tag went elsewhere, and clicks the button again without typing: the tag goes at the caret, since the value has ended.
- Two delimiters that arrive in one `input` event (`jo, ` after the `@`, with `delimiters: ',| '`): both stay after the tag, with the caret between them. Before, the first one was deleted.

## Evidence

Measured in Chromium, Firefox and WebKit, on `next` at ec7127df and with the change, with a field that holds `Hi @jo`:

| The caret | `next` | Now |
|---|---|---|
| Before the `@`, then a button | tag lost | at the caret |
| Before the `@`, focus kept | replaces `@jo` | at the caret |
| At the start, `blur()` | throws | at the caret (WebKit: at the end) |
| Inside `@jo`, then a button | tag lost | replaces `@jo` |
| After the End key, then a button | tag lost | replaces `@jo` |
| Right after `@jo`, then a button | replaces `@jo` | the same |
| After `removeAllTags()` or `loadOriginalValues()` | throws | in the field: at the caret, or where it was saved |

## Not verified

- Desktop Safari, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
