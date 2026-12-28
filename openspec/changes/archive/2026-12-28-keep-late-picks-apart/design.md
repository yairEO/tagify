# Design

## Cause

- #1784: the timer at the end of `selectOption()` gives the input the focus. It looks for a field that the user went on to only when a tag was edited. In mix mode `prefixedTextToTag()` also places the caret after the new tag, which takes the focus along.
- #1787: `state.tag` and `state.selection` hold one typed tag, the one typed last. A late answer uses these, whatever the suggestion was picked for.

## Decisions

A "typed tag" is the text of a tag that the user is typing in mix mode, such as `@ban`, which `state.tag` describes.

- **"Another field" means what it means after a slow `beforeRemoveTag` hook (#1763).** Its check moves from `focusInputOnceRemoved()` to `getFocusedField()` in `helpers.js`, unchanged. A button does not count: it may be the button of the app's own dialog that answers the hook.
- **A pick keeps a Range right after the prefix of its typed tag.** The browser moves a Range along when text before it changes or its text node is split, so nothing has to be computed when the hook answers. `onMixTagsInput()` makes it (`state.tagStart`) where it finds the typed tag. It is not in `state.tag`, since the `input` event passes that object to the app. A Range at the end of the typed tag was tried first: it moves back when the user deletes the last letter and types it again.
- **The typed tag is still there** when its text still stands at that Range, and no more was typed right after it. A space ends it: `@ban and` is the typed tag and a word.
- **A deleted typed tag adds nothing.** Before, the suggestion could be added at the caret.
- **A typed tag stays text when its tag would be refused because of the pick before it**: the same suggestion with `duplicates: false`, or `maxTags` reached. The refused tag would leave after a second, and take the typed text along. With `keepInvalidTags` it stays, so it is made.
- **Of two suggestions picked for one typed tag, the last one counts**: `banana` for `@ban`, and then `ban me` for `@ban m`.
- **Another typed tag is treated as the edit of another tag is since #1762**: `selectOption()` leaves the focus and the list to it. So this adds no second way through `selectOption()`; its argument `otherEdit` is now `otherWork`.
- **The caret stays where the user put it**, unless it is still in the typed tag. It is put back by hand: WebKit loses it when its text node is split, and Chromium types in another place than the selection says.
- **No space is added after a tag when the user typed one already.** Anything else that the app chose as `mixMode.insertAfterTag` is added.
- **What the observer of the input would do later is done before the caret is put back** (`handleInputChanges()`, taken out of `placeCaretAfterInsert()`). On a new line it moves the caret before the tag.

Rejected: to keep a list of all typed tags of the field. Only one that a suggestion was picked for matters, and the pick can hold it. Also rejected: to compare the text of the whole text node, as before. A second typed tag in the same node changes it.

## Situations

Mix mode, a suggestion is picked for `@ban`. Each has a test.

| Before the hook answers, the user… | Before | Now |
|---|---|---|
| picks one for a second typed tag | the second typed tag is replaced twice, the first stays text | each is replaced |
| is still typing a second tag | that one is replaced or nothing is added | the first is replaced, typing goes on with the list |
| types on after a space | nothing is added | the typed tag is replaced |
| types on without a space (`@bandit`) | nothing is added | same |
| types text before the typed tag | nothing is added | the typed tag is replaced |
| deletes the last letter and types it again | the typed tag is replaced | same |
| deletes the typed tag | the suggestion is added at the caret | nothing is added |
| deletes the typed tag, and types another | that one is replaced (Firefox, WebKit) | nothing is added |
| goes on to another field | the tag is added, the focus jumps back | the tag is added, the focus stays |

## Recorded, not coded

- A user who went on to a button or a link still loses the focus to the input, as after a slow `beforeRemoveTag` hook. While a tag was edited they do not (#1740).
- A comma or another sign right after the typed tag (`@ban, `) counts as typed on in it, so nothing is added, as before: values such as `john.doe` hold signs.
- In a browser without `checkVisibility()` (Chrome before 105, Firefox before 106, Safari before 17.4) the focus still jumps.
- Escape closed the list of the second typed tag, and the first is replaced: the list opens again at the next letter, since its place in the text (`baseOffset`) is another one.
- The list that is open for the second typed tag still offers the suggestion just added for the first, until the next letter. So it was with any tag that is added while the list is open.
- The focus is in another field when the hook answers, and the app then calls `addTags()`: that tag goes to the end of the text, not after the picked one.
- The text box of the app's own dialog answers the hook, and is still visible, as while it fades out: the focus stays there. So it is after a slow `beforeRemoveTag` hook.
- Two suggestions are picked for one typed tag, and the hook agrees to the first before it refuses the second: nothing is added, the text stays.
- A whitelist of strings with `dropdown.enabled: 0`, and the same suggestion picked right after a bare `@` for two typed tags: the second becomes a refused tag, and its `@` goes with it.
- A typed tag that stays text because `maxTags` is reached fires no `invalid`.
- Three suggestions are picked, two for one typed tag and then one for another, and the hook agrees to all: the first one counts for the first typed tag.
- The caret is moved with the arrow keys out of the typed tag, while its list is open, and Enter picks a suggestion: the caret now stays there, also when the hook answers at once.

## Not verified

- Safari and Firefox on a real desktop, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
