# Design

## Cause

- **#1740**: the click or Enter takes the focus out of the tag while the hook is pending, so `onEditTagBlur()` saves the typed text. When the hook answers no edit is open, and `selectOption()` adds a new tag.
- **#1741**: `selectOption()` finds no data for the "no match" item and passes the text of the input, which in mix mode is the whole field.
- **#1742**: `updateValueByDOMTags()` left out the tag of `addEmptyTag()` only while its `value` was empty.

## Decisions

- **The edit waits** (`pendingPick`, on the text element, set before the hook is called: a hook that opens a dialog takes the focus at once). Until the hook answers, `onEditTagBlur()` only fires `blur` and closes the list, as before. Then the suggestion is chosen for that tag, or, if nothing was chosen and the focus has left it, the blur is done late.
- **One function for both ways to choose**: `askSuggestionClick()` holds the call of the hook that the click and Enter each had.
- **The last pick counts.** With `closeOnSelect: false` the list stays open, and the user may pick another suggestion before the first answer. Text typed or pasted in the tag withdraws the pick: it is then the user's last word.
- **The "no match" item does not wait.** It stands for the typed text, which the blur saves.
- **Meanwhile the user may act.** If the edit has ended (Escape, the tag was removed), the suggestion is dropped. If the focus is in another field, in the input or in another tag, it stays there. If the list has changed, the suggestion is still the one that was picked (`pickedData`).
- **#1741 reads `state.tag.value`**, the typed mention. With none (the app opened the list with `dropdown.show('text')`), nothing is added: no text of the field is meant.
- **#1742: a mark on the element, `isNewTag`**, set by `addEmptyTag()`. Until its text is confirmed and allowed the tag is not in the value. The end of the edit puts another element in its place, without the mark. Every way to end the edit follows from it: confirmed unchanged, it is saved, after the same checks as typed text (`maxTags`, duplicates); refused with `editTags.keepInvalid: false`, or in select mode, the given `value` is not saved; Escape removes it.
- **Escape changes a rule merged shortly before (#1743)**: there a tag with a given `value` stayed. It was then on screen and not in the field. Its test is replaced. The coordinator of the work chose this; the maintainer may overrule it.

Rejected for #1740: to let the blur save the typed text, and to replace that tag once the hook answers. The unfinished text would be validated, saved and reported (`invalid`, `change`), and with a refusal there would be two edits to undo. Also `preventDefault()` on the click: it does not help for Enter, or when the user clicks elsewhere meanwhile.

Rejected for #1742: only to skip the tag while its edit is open. Then after Escape, or a confirmation without a change, `x` would be on screen and not in the field, as it was before a refusal. 

## Situations

With a `suggestionClick` hook that answers late, by click and Enter.

| Situation | Before | Now |
|---|---|---|
| a suggestion chosen during an edit, normal and mix mode | the typed text is saved, and the suggestion is added as a new tag | it replaces the tag |
| … in select mode | the typed text is saved, then the suggestion | only the suggestion is |
| … the hook refuses | the typed text is saved | same, once the hook has answered |
| … the suggestion is refused | it is shown as a refused new tag | the edit stays open, as with a fast hook |
| … the hook opens a dialog (native or the app's own) | the tag gets the typed text, and the suggestion is added | it replaces the tag |
| … after typing in the tag again | not possible | the typed text is saved |
| … after a click on another field | the focus is taken back (not in select mode) | the focus stays there |
| … after a double-click on another tag | the suggestion replaces that other tag | it replaces the first, and the other edit goes on |
| … after typing in the input | the suggestion is lost | it replaces the tag, and the typed text stays |
| … after Escape, or the tag was removed | a new tag is added | nothing is added |
| two suggestions are picked (`closeOnSelect: false`) | both are added | the last one replaces the tag |
| the hook refuses while the user types in the text of mix mode | the caret stays | same |

For the tag of `addEmptyTag({ value: 'x' })`:

| Situation | Before | Now |
|---|---|---|
| a refused text | `x` is saved | nothing is saved, the edit stays open |
| … with `editTags.keepInvalid: false` | `x` is saved | the tag is removed |
| … in select mode | `x` is saved. For `addEmptyTag()` the refused text stays on screen, unsaved | nothing is saved, the edit stays open |
| Enter or a click elsewhere, unchanged | `x` is on screen, not in the field | `x` is saved, or refused when `maxTags` is reached or it is a duplicate |
| Escape | `x` is on screen, not in the field | the tag is removed |
| another tag changes meanwhile | `x` is saved | it is not |
| with `tagTextProp`, `{ value: '7', name: 'Ann' }` edited to `Annx` | saved with the value `7` | same |

## Recorded, not coded

- A hook that never answers leaves the edit waiting: the field keeps the old value of that tag.
- `addEmptyTag()` in select mode while a value is selected: both values are saved, as before for typed text.
- In mix mode `addEmptyTag()` puts the tag outside the text, so it is never in the field. While its edit is open, `onMixTagsInput()` counts it. Older.
- A `beforeKeyDown` hook that answers late: Enter during an edit saves the typed text first (read in the code, not run). Another hook.
- While the edit waits, Backspace on another focused tag (`a11y.focusableTags`) does nothing, as while a refused edit is open.
- A late refusal clears a text selection that the user made elsewhere in the page meanwhile.
- `addEmptyTag({ value: 'x', editable: false })` opens no edit, so nobody can confirm the tag, and it is not saved. Before, the next change of another tag could save it.
- With `editTags.keepInvalid: false`, the `beforeRemoveTag` hook is asked before a refused new tag goes, as for `addEmptyTag()` before.
- When the app locks the field (`setReadonly(true)`) while the edit waits, the edit stays open, as an edit that has the focus does.
- A suggestion picked in the input replaces a tag that the user opens for an edit before the hook answers. Older, opened as an issue of its own.
- Outside an edit, a late answer still moves the focus to the input, also when the user went on to another field. Older.

## Not verified

- Safari and Firefox on a real desktop, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
