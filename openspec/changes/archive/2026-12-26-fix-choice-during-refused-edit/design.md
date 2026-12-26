# Design

## Cause

`selectOption()` (`src/parts/suggestions.js`) gives a choice to `onEditTagDone()` whenever `state.editing` is set. A refused edit stays open after the focus left the tag (`onEditTagBlur()` returns early with `editTags.keepInvalid`), and so did `state.editing`. It said "an edit is open", while every reader of it asks "is the user typing in a tag": the choice, the list (which then offered no item for the typed text), Backspace in mix mode, a click on another tag.

## Decision

`onFocusBlur()` resets `state.editing` when the input gets the focus. The other half was there already: the text of an edited tag has a `focus` listener that sets it again (`editTag()`, #1624).

Two faults of mix mode had to go with it, since in Firefox the typing did not leave the tag with the focus:

- The caret stayed in the tag when no click placed it. It is put after the tag.
- `onKeydown()` put a `<br>` at the caret for Enter, also in an edited tag, where Enter ends the edit. After a refusal it stayed there, and Firefox typed into it although the caret was after the tag. In Chromium the same `<br>` split the text, which gave the spaces of #1641.

Three guards against what `state.editing` stopped until now:

- `editTag()` on a tag that is already edited only gives its text the focus again. With `backspace: 'edit'`, Backspace after the refused tag would otherwise start a second edit, and Escape would bring back the refused text. In normal mode with the list closed that happened before this change too.
- With `backspace: 'edit'` in mix mode, a caret that stands between two children of the input, as it now does after the refused tag, gave `editTag(null)`, which edits the last tag of the field. When the tag before the caret has an open refused edit, that edit goes on now. For any other tag nothing changes (next section).
- A Backspace or Delete pressed in an edited tag is ignored by the mix-mode case of `onKeydown()` also when `beforeKeyDown` answers after the user has left the tag. It would act on the tag at the new caret.

Rejected:

- To compare the focused element in `selectOption()`: a click on the list, or a `suggestionClick` hook that answers late, finds the focus gone from the tag that is edited. And the other readers of `state.editing` would stay wrong.
- To end the refused edit when the focus leaves: `editTags.keepInvalid` promises that it stays until Escape.

## Situations

The old and the new code were run side by side in the three engines, in mix and normal mode, with a refused edit open.

| Situation | Before | Now |
|---|---|---|
| Suggestion chosen for text typed in the input, with Enter, a click, or a late `suggestionClick` hook | replaces the refused tag | a new tag |
| The user is back in the refused tag and chooses there, also with a late hook | replaces the tag | same |
| Another tag is edited, and a suggestion chosen | replaces that other tag | same |
| Escape, or a correction, in the refused tag after the input had the focus | works | same |
| Click on another tag | no `click`, no edit on one click | as without a refused edit |
| Backspace directly after the refused tag, mix mode | Chromium: nothing. WebKit: all the text and tags go | removes that tag |
| Tab on a highlighted suggestion, normal mode | makes a tag of the typed text | completes the suggestion, as without a refused edit |
| `removeTags()` on the refused tag, after the focus moved on | goes at once | goes with its transition, as any tag |
| `addTags()`, `removeAllTags()` | works | same |
| The input gets the focus by Tab or `focus()`, mix mode, Firefox | the typing goes on in the tag | the typing goes after the tag |

Select mode keeps no refused edit open (#1624), and its input is hidden while a value is selected.

## Recorded, not coded

- With `backspace: 'edit'` in mix mode, Backspace right after an edit that ended validly still edits the last tag of the field, not the one before the caret. An older fault: #1687.
- With a `suggestionClick` hook that answers late, the choice goes where the user is when it answers. Chosen in the input, and then a click back into the refused tag before the answer: the choice replaces that tag, as before this change. Chosen in the refused tag, and then a click into the input: the choice becomes a new tag.
- A refused tag that is removed after the focus moved on has a transition. An edit that goes on in it during that transition is not guarded (#1627 is the same for an edit in progress).

## Not verified

- Safari and Firefox on a real desktop, and Android. The tests ran in Playwright's builds.

## Open Questions

None.
